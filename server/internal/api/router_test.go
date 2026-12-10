package api

import (
	"bytes"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"image"
	"image/color"
	"image/png"
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"novatools/server/internal/auth"
	"novatools/server/internal/credits"
	"novatools/server/internal/creem"
	"novatools/server/internal/ratelimit"
	"novatools/server/internal/storage"
	"novatools/server/internal/testdb"
)

type testApp struct {
	h      *Handlers
	router http.Handler
	user   string
	cookie *http.Cookie
}

func newTestApp(t *testing.T, balance int64) *testApp {
	t.Helper()
	gin.SetMode(gin.TestMode)
	auth.Init("test-secret-for-novatools-integration")
	dir := t.TempDir()
	database, cfg := testdb.Open(t, dir)
	cfg.SiteURL, cfg.CreemWebhookSecrt = "http://localhost:3000", "test-webhook-secret"
	h := &Handlers{DB: database, CFG: cfg, Credits: credits.NewStore(database), Creem: creem.New(cfg), Storage: storage.New(dir, database), Limiter: ratelimit.New()}
	h.SendVerification = func(string, string) error { return nil }
	user := uuid.NewString()
	if _, err := database.Exec(`INSERT INTO users(id,email,password_hash) VALUES(?,?,'unused')`, user, user+"@example.com"); err != nil {
		t.Fatal(err)
	}
	if balance > 0 {
		if _, _, err := h.Credits.Grant(user, balance, credits.ReasonSignupBonus, "signup:"+user, nil); err != nil {
			t.Fatal(err)
		}
	}
	token, err := auth.CreateToken(auth.Session{UserID: user, Email: user + "@example.com"})
	if err != nil {
		t.Fatal(err)
	}
	return &testApp{h, NewRouter(h), user, &http.Cookie{Name: auth.SessionCookie, Value: token}}
}

func (a *testApp) request(t *testing.T, method, path string, body any, cookie *http.Cookie) *httptest.ResponseRecorder {
	t.Helper()
	return a.requestAs(t, method, path, "", "", body, cookie)
}

// requestAs calls the API from remote. forwardedFor is the X-Forwarded-For a
// reverse proxy in front of Next.js (or a forged one) would have supplied.
func (a *testApp) requestAs(t *testing.T, method, path, remote, forwardedFor string, body any, cookie *http.Cookie) *httptest.ResponseRecorder {
	t.Helper()
	var data []byte
	if body != nil {
		var err error
		data, err = json.Marshal(body)
		if err != nil {
			t.Fatal(err)
		}
	}
	req := httptest.NewRequest(method, path, bytes.NewReader(data))
	req.Header.Set("Content-Type", "application/json")
	if remote != "" {
		req.RemoteAddr = remote
	}
	if forwardedFor != "" {
		req.Header.Set("X-Forwarded-For", forwardedFor)
	}
	if cookie != nil {
		req.AddCookie(cookie)
	}
	out := httptest.NewRecorder()
	a.router.ServeHTTP(out, req)
	return out
}

const viaNext = "127.0.0.1:50000"

func TestHealthReflectsDatabaseAvailability(t *testing.T) {
	a := newTestApp(t, 0)
	requireStatus(t, a.request(t, "GET", "/api/health", nil, nil), http.StatusOK)
	if err := a.h.DB.Close(); err != nil {
		t.Fatal(err)
	}
	requireStatus(t, a.request(t, "GET", "/api/health", nil, nil), http.StatusServiceUnavailable)
}

// secondUser registers another account and returns its session cookie.
func (a *testApp) secondUser(t *testing.T) *http.Cookie {
	t.Helper()
	id := uuid.NewString()
	if _, err := a.h.DB.Exec(`INSERT INTO users(id,email,password_hash) VALUES(?,?,'unused')`, id, id+"@example.com"); err != nil {
		t.Fatal(err)
	}
	token, err := auth.CreateToken(auth.Session{UserID: id, Email: id + "@example.com"})
	if err != nil {
		t.Fatal(err)
	}
	return &http.Cookie{Name: auth.SessionCookie, Value: token}
}

func requireStatus(t *testing.T, r *httptest.ResponseRecorder, status int) {
	t.Helper()
	if r.Code != status {
		t.Fatalf("status=%d, want %d: %s", r.Code, status, r.Body.String())
	}
}

func (a *testApp) requireBalance(t *testing.T, want int64) {
	t.Helper()
	got, err := a.h.Credits.GetBalance(a.user)
	if err != nil || got != want {
		t.Fatalf("balance=%d, want %d, error=%v", got, want, err)
	}
}

func testImage(t *testing.T) string {
	t.Helper()
	img := image.NewRGBA(image.Rect(0, 0, 32, 32))
	for y := 0; y < 32; y++ {
		for x := 0; x < 32; x++ {
			img.Set(x, y, color.RGBA{uint8(x * 8), uint8(y * 8), 120, 255})
		}
	}
	var data bytes.Buffer
	if err := png.Encode(&data, img); err != nil {
		t.Fatal(err)
	}
	return base64.StdEncoding.EncodeToString(data.Bytes())
}

func TestAuthAndSignupBonus(t *testing.T) {
	a := newTestApp(t, 0)
	var verificationLink string
	a.h.SendVerification = func(_, link string) error { verificationLink = link; return nil }
	body := gin.H{"email": "new@example.com", "password": "test-password-123"}
	r := a.request(t, "POST", "/api/auth/signup", body, nil)
	requireStatus(t, r, 200)
	cookies := r.Result().Cookies()
	if len(cookies) != 1 || !cookies[0].HttpOnly {
		t.Fatal("signup must set an httpOnly session")
	}
	for _, path := range []string{"/api/auth/me", "/api/credits"} {
		status := a.request(t, "GET", path, nil, cookies[0])
		requireStatus(t, status, 200)
		// Per-session JSON must not sit in a shared cache, and must not be
		// sniffed into a different type than declared.
		if status.Header().Get("Cache-Control") != "no-store" || status.Header().Get("X-Content-Type-Options") != "nosniff" {
			t.Fatalf("missing cache/nosniff headers on %s", path)
		}
		requireStatus(t, a.request(t, "GET", path, nil, nil), 401)
	}
	requireStatus(t, a.request(t, "POST", "/api/auth/signup", body, nil), 409)
	verificationURL, err := url.Parse(verificationLink)
	if err != nil {
		t.Fatal(err)
	}
	requireStatus(t, a.request(t, "POST", "/api/auth/verify-email", gin.H{"token": verificationURL.Fragment}, nil), 200)
	// One account row and exactly one bonus entry after verification.
	for query, want := range map[string]int{
		`SELECT COUNT(*) FROM users WHERE email='new@example.com'`:                                                                        1,
		`SELECT COUNT(*) FROM credit_ledger WHERE reason='signup_bonus' AND user_id=(SELECT id FROM users WHERE email='new@example.com')`: 1,
	} {
		var got int
		if err := a.h.DB.QueryRow(query).Scan(&got); err != nil || got != want {
			t.Fatalf("got %d rows, want %d for %q (error=%v)", got, want, query, err)
		}
	}
	requireStatus(t, a.request(t, "POST", "/api/auth/login", gin.H{"email": "new@example.com", "password": "wrong-password"}, nil), 401)
	login := a.request(t, "POST", "/api/auth/login", body, nil)
	requireStatus(t, login, 200)
	var response struct {
		User struct{ Credits int }
	}
	if err := json.Unmarshal(login.Body.Bytes(), &response); err != nil || response.User.Credits != SignupBonusCredits {
		t.Fatalf("signup must grant exactly %d credits once: %s", SignupBonusCredits, login.Body)
	}
	logout := a.request(t, "POST", "/api/auth/logout", nil, cookies[0])
	requireStatus(t, logout, 200)
	if logout.Result().Cookies()[0].MaxAge != -1 {
		t.Fatal("logout must clear session")
	}
	requireStatus(t, a.request(t, "GET", "/api/auth/me", nil, cookies[0]), 401)
	// Logging out one session must not revoke another login for the account.
	requireStatus(t, a.request(t, "GET", "/api/auth/me", nil, login.Result().Cookies()[0]), 200)
}

func TestDemoToolsWorkWithoutCreditsAndEnforceFileOwnership(t *testing.T) {
	a := newTestApp(t, 0)
	imageBody := gin.H{"imageBase64": testImage(t), "mimeType": "image/png", "marketplace": "amazon"}
	cases := []struct {
		method, tool string
		body         any
	}{
		{"POST", "remove-bg", imageBody},
		{"POST", "compliance", imageBody},
		{"PUT", "compliance", imageBody},
		{"POST", "detect", gin.H{"text": "这是一段测试。 " + strings.Repeat("word ", 1000)}},
		{"POST", "humanize", gin.H{"text": "Write this naturally.", "tone": "neutral"}},
		{"POST", "copy", gin.H{"productName": "Nova", "productDescription": "A credit based toolbox", "platforms": []string{"instagram", "ad-headlines"}}},
		{"POST", "resume", gin.H{"resume": strings.Repeat("Factual career notes. ", 5), "jobDescription": "Looking for an experienced Go engineer.", "mode": "generate"}},
		{"POST", "policy", gin.H{"companyName": "Nova", "siteType": "saas", "dataCollected": []string{"account"}, "jurisdictions": []string{"gdpr", "ccpa"}}},
	}
	balance := int64(0)
	for _, tc := range cases {
		t.Run(tc.method+"/"+tc.tool, func(t *testing.T) {
			r := a.request(t, tc.method, "/api/tools/"+tc.tool, tc.body, a.cookie)
			requireStatus(t, r, 200)
			var result struct {
				Mock         bool   `json:"mock"`
				CreditsSpent int64  `json:"creditsSpent"`
				ImageURL     string `json:"imageUrl"`
			}
			if err := json.Unmarshal(r.Body.Bytes(), &result); err != nil || !result.Mock || result.CreditsSpent != 0 {
				t.Fatalf("unexpected tool response: %s", r.Body)
			}
			a.requireBalance(t, balance)
			if result.ImageURL != "" {
				requireStatus(t, a.request(t, "GET", result.ImageURL, nil, a.cookie), 200)
				if file := a.request(t, "GET", result.ImageURL, nil, a.cookie); file.Header().Get("Cache-Control") != "no-store" {
					t.Fatalf("private files must not survive logout in the browser cache: %q", file.Header().Get("Cache-Control"))
				}
				requireStatus(t, a.request(t, "GET", result.ImageURL, nil, a.secondUser(t)), 404)
			}
		})
	}
	r := a.request(t, "POST", "/api/tools/headshot", gin.H{"images": []gin.H{{"base64": imageBody["imageBase64"], "mimeType": "image/png"}}, "style": "corporate"}, a.cookie)
	requireStatus(t, r, 200)
	var job struct{ JobID string }
	if err := json.Unmarshal(r.Body.Bytes(), &job); err != nil || job.JobID == "" {
		t.Fatalf("missing job: %s", r.Body)
	}
	a.requireBalance(t, balance)
	deadline := time.Now().Add(10 * time.Second)
	for {
		r = a.request(t, "GET", "/api/tools/headshot/"+job.JobID, nil, a.cookie)
		requireStatus(t, r, 200)
		var response struct{ Job headshotJob }
		if err := json.Unmarshal(r.Body.Bytes(), &response); err != nil {
			t.Fatal(err)
		}
		if response.Job.Status == "succeeded" {
			if len(response.Job.Images) != 8 {
				t.Fatalf("headshot must return 8 images: %s", r.Body)
			}
			break
		}
		if response.Job.Status == "failed" || time.Now().After(deadline) {
			t.Fatalf("headshot did not complete: %s", r.Body)
		}
		time.Sleep(20 * time.Millisecond)
	}
	requireStatus(t, a.request(t, "GET", "/api/tools/headshot", nil, a.cookie), 200)
	var charged int
	if err := a.h.DB.QueryRow(`SELECT credits_charged FROM generation_jobs WHERE id=?`, job.JobID).Scan(&charged); err != nil || charged != 0 {
		t.Fatalf("demo headshot recorded charge=%d, error=%v", charged, err)
	}
	var spends int
	if err := a.h.DB.QueryRow(`SELECT COUNT(*) FROM credit_ledger WHERE user_id=? AND reason='tool_usage'`, a.user).Scan(&spends); err != nil || spends != 0 {
		t.Fatalf("demos created %d debits, error=%v", spends, err)
	}
}

func TestNoChargeForInvalidOrUnavailableRequests(t *testing.T) {
	a := newTestApp(t, 15)
	requireStatus(t, a.request(t, "POST", "/api/tools/detect", gin.H{"text": "   "}, a.cookie), 400)
	requireStatus(t, a.request(t, "POST", "/api/tools/remove-bg", gin.H{"imageBase64": strings.Repeat("x", 64), "mimeType": "image/png"}, a.cookie), 400)
	a.h.CFG.ReplicateToken = "test-token"
	requireStatus(t, a.request(t, "POST", "/api/tools/headshot", gin.H{"images": []gin.H{{"base64": testImage(t), "mimeType": "image/png"}}, "style": "corporate"}, a.cookie), 402)
	requireStatus(t, a.request(t, "POST", "/api/billing/checkout", gin.H{"packId": "pro"}, a.cookie), 503)
	a.h.CFG.IsProd = true
	requireStatus(t, a.request(t, "POST", "/api/tools/detect", gin.H{"text": "Test text"}, a.cookie), 503)
	a.requireBalance(t, 15)
}

func TestConfiguredWordToolsChargeByInputLength(t *testing.T) {
	a := newTestApp(t, 10)
	provider := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var body struct {
			ResponseFormat json.RawMessage `json:"response_format"`
		}
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			t.Fatal(err)
		}
		content := "A natural rewrite."
		if len(body.ResponseFormat) > 0 {
			content = `{"score":20,"verdict":"human","sentences":[{"text":"A sentence.","aiProbability":20}],"notes":"An estimate."}`
		}
		json.NewEncoder(w).Encode(gin.H{"choices": []gin.H{{"message": gin.H{"content": content}}}})
	}))
	defer provider.Close()
	a.h.CFG.OpenAIKey, a.h.CFG.OpenAIBaseURL = "test-key", provider.URL
	balance := int64(10)
	for _, tc := range []struct {
		tool, text string
		cost       int64
	}{
		{"detect", strings.Repeat("word ", 1000), 1},
		{"detect", strings.Repeat("word ", 1000) + "中", 2},
		{"humanize", strings.Repeat("中", 1000), 2},
		{"humanize", strings.Repeat("中", 1001), 4},
	} {
		r := a.request(t, "POST", "/api/tools/"+tc.tool, gin.H{"text": tc.text}, a.cookie)
		requireStatus(t, r, 200)
		var response struct {
			CreditsSpent int64
			Mock         bool
		}
		if err := json.Unmarshal(r.Body.Bytes(), &response); err != nil || response.Mock || response.CreditsSpent != tc.cost {
			t.Fatalf("incorrect charge: %s", r.Body)
		}
		balance -= tc.cost
		a.requireBalance(t, balance)
	}
}

func TestDemoHeadshotFailureDoesNotGrantUnchargedRefund(t *testing.T) {
	a := newTestApp(t, 0)
	params, err := json.Marshal(headshotParams{Style: "corporate", Mock: true})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := a.h.DB.Exec(`INSERT INTO generation_jobs(id,user_id,tool,status,params,result_files,credits_charged) VALUES('demo-job',?,'headshot','generating',?,'[]',0)`, a.user, string(params)); err != nil {
		t.Fatal(err)
	}
	a.h.generateHeadshots(a.user, "demo-job")
	a.requireBalance(t, 0)
	job, err := a.h.readJob(a.user, "demo-job")
	if err != nil || job.Status != "failed" {
		t.Fatalf("demo job=%+v, error=%v", job, err)
	}
	var refunds int
	if err := a.h.DB.QueryRow(`SELECT COUNT(*) FROM credit_ledger WHERE user_id=?`, a.user).Scan(&refunds); err != nil || refunds != 0 {
		t.Fatalf("demo failure created %d ledger entries, error=%v", refunds, err)
	}
}

func TestProviderFailuresRefundCredits(t *testing.T) {
	for _, content := range []string{"provider-error", "{}"} {
		t.Run(content, func(t *testing.T) {
			a := newTestApp(t, 30)
			provider := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				if content == "provider-error" {
					http.Error(w, "provider unavailable", 503)
					return
				}
				json.NewEncoder(w).Encode(gin.H{"choices": []gin.H{{"message": gin.H{"content": content}}}})
			}))
			defer provider.Close()
			a.h.CFG.OpenAIKey, a.h.CFG.OpenAIBaseURL = "test-key", provider.URL
			for _, tc := range []struct {
				tool string
				body any
			}{
				{"detect", gin.H{"text": "A sample sentence."}},
				{"resume", gin.H{"resume": strings.Repeat("Factual work experience. ", 4), "jobDescription": "We are looking for a Go engineer."}},
				{"compliance", gin.H{"imageBase64": testImage(t), "mimeType": "image/png", "marketplace": "amazon"}},
				{"copy", gin.H{"productName": "Nova", "productDescription": "A toolbox", "platforms": []string{"instagram"}}},
				{"policy", gin.H{"companyName": "Nova", "siteType": "saas", "dataCollected": []string{"account"}, "jurisdictions": []string{"gdpr"}}},
			} {
				r := a.request(t, "POST", "/api/tools/"+tc.tool, tc.body, a.cookie)
				requireStatus(t, r, 502)
				a.requireBalance(t, 30)
			}
		})
	}
}

func (a *testApp) webhook(t *testing.T, event any, validSignature bool) *httptest.ResponseRecorder {
	t.Helper()
	raw, err := json.Marshal(event)
	if err != nil {
		t.Fatal(err)
	}
	mac := hmac.New(sha256.New, []byte(a.h.CFG.CreemWebhookSecrt))
	mac.Write(raw)
	signature := hex.EncodeToString(mac.Sum(nil))
	if !validSignature {
		signature = "invalid"
	}
	req := httptest.NewRequest("POST", "/api/webhooks/creem", bytes.NewReader(raw))
	req.Header.Set("creem-signature", signature)
	out := httptest.NewRecorder()
	a.router.ServeHTTP(out, req)
	return out
}

func TestPaymentReplayAndPartialRefunds(t *testing.T) {
	a := newTestApp(t, 15)
	a.h.CFG.CreemTestMode, a.h.CFG.CreemProdPro = true, "product-pro"
	purchase := paidEvent(a.user, "pro", "product-pro")
	requireStatus(t, a.webhook(t, purchase, false), 401)
	a.requireBalance(t, 15)
	for i := 0; i < 2; i++ {
		requireStatus(t, a.webhook(t, purchase, true), 200)
		a.requireBalance(t, 415)
	}
	purchase["id"] = "another-event-for-same-checkout"
	requireStatus(t, a.webhook(t, purchase, true), 200)
	a.requireBalance(t, 415)
	refund := gin.H{"id": "event-refund", "eventType": "refund.created", "object": gin.H{"id": "refund-1", "status": "succeeded", "mode": "test", "refund_amount": 745, "transaction": gin.H{"order": "order-1", "amount_paid": 1490}}}
	for i := 0; i < 2; i++ {
		requireStatus(t, a.webhook(t, refund, true), 200)
		a.requireBalance(t, 215)
	}
	refund["id"] = "another-event-for-same-refund"
	requireStatus(t, a.webhook(t, refund, true), 200)
	a.requireBalance(t, 215)
	refund["id"] = "event-refund-2"
	refund["object"].(gin.H)["id"] = "refund-2"
	refund["object"].(gin.H)["refund_amount"] = 1490
	requireStatus(t, a.webhook(t, refund, true), 200)
	a.requireBalance(t, 15)
}

func TestOutOfOrderRefundRemainsRetryable(t *testing.T) {
	a := newTestApp(t, 15)
	a.h.CFG.CreemTestMode, a.h.CFG.CreemProdStarter = true, "product-starter"
	refund := gin.H{"id": "early-refund", "eventType": "refund.created", "object": gin.H{"id": "refund-1", "status": "succeeded", "mode": "test", "refund_amount": 590, "transaction": gin.H{"order": "order-1", "amount_paid": 590}}}
	requireStatus(t, a.webhook(t, refund, true), 500)
	a.requireBalance(t, 15)
	purchase := paidEvent(a.user, "starter", "product-starter")
	requireStatus(t, a.webhook(t, purchase, true), 200)
	a.requireBalance(t, 115)
	requireStatus(t, a.webhook(t, refund, true), 200)
	a.requireBalance(t, 15)
}

type roundTripFunc func(*http.Request) (*http.Response, error)

func (f roundTripFunc) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }

func TestCheckoutCreatesCreemSessionWithoutGrantingCredits(t *testing.T) {
	a := newTestApp(t, 15)
	a.h.CFG.CreemAPIKey = "test-creem-key"
	a.h.CFG.CreemProdPro = "product-pro"
	a.h.CFG.CreemTestMode = true
	a.h.Creem.HTTP = &http.Client{Transport: roundTripFunc(func(r *http.Request) (*http.Response, error) {
		if r.URL.String() != "https://test-api.creem.io/v1/checkouts" || r.Header.Get("x-api-key") != "test-creem-key" {
			t.Fatalf("unexpected checkout request: %s", r.URL)
		}
		var body struct {
			ProductID  string `json:"product_id"`
			SuccessURL string `json:"success_url"`
			Metadata   struct {
				UserID  string `json:"userId"`
				PackID  string `json:"packId"`
				Credits int    `json:"credits"`
			} `json:"metadata"`
		}
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			t.Fatal(err)
		}
		if body.ProductID != "product-pro" || body.Metadata.UserID != a.user || body.Metadata.PackID != "pro" || body.Metadata.Credits != 400 || body.SuccessURL != "http://localhost:3000/billing/success?pack=pro" {
			t.Fatalf("incorrect checkout payload: %+v", body)
		}
		return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader(`{"id":"checkout-1","checkout_url":"https://checkout.creem.io/test"}`)), Header: http.Header{}}, nil
	})}
	r := a.request(t, "POST", "/api/billing/checkout", gin.H{"packId": "pro"}, a.cookie)
	requireStatus(t, r, 200)
	if !strings.Contains(r.Body.String(), `"checkoutUrl":"https://checkout.creem.io/test"`) {
		t.Fatalf("missing checkout redirect: %s", r.Body)
	}
	// Invalid provider output must not yield a successful checkout response.
	for _, response := range []string{"", `{}`, `{"id":"checkout-1","checkout_url":"javascript:alert(1)"}`,
		`{"id":"checkout-1","checkout_url":"https://creem.io.malicious.example/pay"}`,
		`{"id":"checkout-1","checkout_url":"http://checkout.creem.io/pay"}`} {
		a.h.Creem.HTTP.Transport = roundTripFunc(func(r *http.Request) (*http.Response, error) {
			return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader(response))}, nil
		})
		requireStatus(t, a.request(t, "POST", "/api/billing/checkout", gin.H{"packId": "pro"}, a.cookie), 502)
	}
	a.requireBalance(t, 15)
}

func TestPaymentsRequireCompleteConfiguration(t *testing.T) {
	a := newTestApp(t, 15)
	a.h.CFG.CreemAPIKey = "test-key"
	a.h.CFG.CreemProdPro = "product-pro"
	a.h.CFG.CreemWebhookSecrt = ""
	requireStatus(t, a.request(t, "POST", "/api/billing/checkout", gin.H{"packId": "pro"}, a.cookie), 503)
	for _, want := range []bool{false, false, true} {
		r := a.request(t, "GET", "/api/billing/checkout", nil, nil)
		requireStatus(t, r, 200)
		var response struct{ Configured bool }
		if err := json.Unmarshal(r.Body.Bytes(), &response); err != nil || response.Configured != want {
			t.Fatalf("configured=%v, want %v: %s", response.Configured, want, r.Body)
		}
		if a.h.CFG.CreemWebhookSecrt == "" {
			a.h.CFG.CreemWebhookSecrt = "test-secret"
		} else {
			a.h.CFG.CreemProdStarter, a.h.CFG.CreemProdBusiness = "product-starter", "product-business"
		}
	}
	a.requireBalance(t, 15)
}

func TestAnonymousRateLimitsArePerClientNotGlobal(t *testing.T) {
	a := newTestApp(t, 0)
	signup := func(ip string, n int) *httptest.ResponseRecorder {
		email := fmt.Sprintf("user-%s-%d@example.com", strings.ReplaceAll(ip, ".", "-"), n)
		return a.requestAs(t, "POST", "/api/auth/signup", viaNext, ip, gin.H{"email": email, "password": "test-password-123"}, nil)
	}
	// One address spends its budget of ten signups an hour ...
	for i := 1; i <= 10; i++ {
		requireStatus(t, signup("203.0.113.1", i), 200)
	}
	requireStatus(t, signup("203.0.113.1", 11), 429)
	// ... while another client behind the same Next.js process is unaffected.
	requireStatus(t, signup("203.0.113.2", 1), 200)

	// Only the loopback peer (Next.js) may vouch for a client address. A
	// caller connecting directly cannot pick its own bucket with a header.
	login := func(remote, ip string, n int) *httptest.ResponseRecorder {
		return a.requestAs(t, "POST", "/api/auth/login", remote, ip,
			gin.H{"email": fmt.Sprintf("nobody-%d@example.com", n), "password": "wrong-password"}, nil)
	}
	for i := 1; i <= 20; i++ {
		requireStatus(t, login("198.51.100.7:6000", fmt.Sprintf("192.0.2.%d", i), i), 401)
	}
	requireStatus(t, login("198.51.100.7:6000", "192.0.2.250", 21), 429) // same peer, capped
	requireStatus(t, login("198.51.100.8:6000", "192.0.2.250", 22), 401) // other peer, fine
}

func TestLoginIsAlsoLimitedPerAccount(t *testing.T) {
	a := newTestApp(t, 0)
	body := gin.H{"email": "Victim@Example.com", "password": "wrong-password"}
	attempt := func(ip string) *httptest.ResponseRecorder {
		return a.requestAs(t, "POST", "/api/auth/login", viaNext, ip, body, nil)
	}
	// Twenty guesses for one account arriving from twenty addresses ...
	for i := 1; i <= 20; i++ {
		requireStatus(t, attempt(fmt.Sprintf("192.0.2.%d", i)), 401)
	}
	// ... exhaust that account's budget, whichever address comes next.
	// The key is the normalized email, so case cannot start a second bucket.
	requireStatus(t, attempt("192.0.2.250"), 429)
	requireStatus(t, a.requestAs(t, "POST", "/api/auth/login", viaNext, "192.0.2.250",
		gin.H{"email": "someone-else@example.com", "password": "wrong-password"}, nil), 401)
}

func TestAuthenticatedRateLimitsArePerUser(t *testing.T) {
	a := newTestApp(t, 0)
	a.h.CFG.ReplicateToken = "test-token" // real path: charged, so 0 credits answers 402
	other := a.secondUser(t)
	start := func(cookie *http.Cookie) *httptest.ResponseRecorder {
		return a.request(t, "POST", "/api/tools/headshot",
			gin.H{"images": []gin.H{{"base64": testImage(t), "mimeType": "image/png"}}, "style": "corporate"}, cookie)
	}
	for i := 0; i < 10; i++ {
		requireStatus(t, start(a.cookie), 402)
	}
	requireStatus(t, start(a.cookie), 429)
	// Both users share the loopback peer address; the second one is unaffected.
	requireStatus(t, start(other), 402)
}

func TestSignupRejectsUnusablePasswordsWithoutLeakingInternals(t *testing.T) {
	a := newTestApp(t, 0)
	// bcrypt caps passwords at 72 bytes; 72 CJK characters are 216 bytes.
	for _, password := range []string{strings.Repeat("a", 100), strings.Repeat("密", 72), "short"} {
		r := a.request(t, "POST", "/api/auth/signup", gin.H{"email": "long@example.com", "password": password}, nil)
		requireStatus(t, r, 400)
		if message := r.Body.String(); !strings.Contains(message, "8 to 72 bytes") || strings.Contains(message, "bcrypt") {
			t.Fatalf("expected a readable password rule, got: %s", message)
		}
	}
	requireStatus(t, a.request(t, "POST", "/api/auth/signup", gin.H{"email": "not-an-email", "password": "test-password-123"}, nil), 400)
	var users int
	if err := a.h.DB.QueryRow(`SELECT COUNT(*) FROM users WHERE email IN ('long@example.com','not-an-email')`).Scan(&users); err != nil || users != 0 {
		t.Fatalf("rejected signups created %d accounts, error=%v", users, err)
	}
}
