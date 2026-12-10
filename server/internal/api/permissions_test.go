package api

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	jwt "github.com/golang-jwt/jwt/v5"
	"novatools/server/internal/auth"
)

func TestProtectedRoutesRejectMissingOrInvalidSessions(t *testing.T) {
	a := newTestApp(t, 15)
	routes := []struct{ method, path string }{
		{"POST", "/api/auth/logout"}, {"GET", "/api/auth/me"}, {"GET", "/api/credits"},
		{"POST", "/api/billing/checkout"}, {"GET", "/api/files/private-file"},
		{"POST", "/api/tools/remove-bg"}, {"POST", "/api/tools/compliance"}, {"PUT", "/api/tools/compliance"},
		{"POST", "/api/tools/headshot"}, {"GET", "/api/tools/headshot"}, {"GET", "/api/tools/headshot/private-job"},
		{"POST", "/api/tools/detect"}, {"POST", "/api/tools/humanize"}, {"POST", "/api/tools/copy"},
		{"POST", "/api/tools/resume"}, {"POST", "/api/tools/policy"},
	}
	for _, route := range routes {
		for _, cookie := range []*http.Cookie{nil, {Name: auth.SessionCookie, Value: "invalid-token"}} {
			requireStatus(t, a.request(t, route.method, route.path, gin.H{}, cookie), 401)
		}
	}
	for name, claims := range map[string]jwt.MapClaims{
		"expired":   {"sub": a.user, "exp": time.Now().Add(-time.Hour).Unix()},
		"no expiry": {"sub": a.user},
		"no user":   {"exp": time.Now().Add(time.Hour).Unix()},
	} {
		t.Run(name, func(t *testing.T) {
			token, err := jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString([]byte("test-secret-for-novatools-integration"))
			if err != nil {
				t.Fatal(err)
			}
			requireStatus(t, a.request(t, "GET", "/api/auth/me", nil, &http.Cookie{Name: auth.SessionCookie, Value: token}), 401)
		})
	}
	for _, path := range []string{"/api/health", "/api/billing/checkout"} {
		requireStatus(t, a.request(t, "GET", path, nil, nil), 200)
	}
	a.requireBalance(t, 15)
}

func TestLogoutRevocationPersistsAndDeletedAccountsLoseAccess(t *testing.T) {
	a := newTestApp(t, 15)
	requireStatus(t, a.request(t, "POST", "/api/auth/logout", nil, a.cookie), 200)
	// A fresh router must still reject a copied cookie after logout.
	a.router = NewRouter(a.h)
	requireStatus(t, a.request(t, "GET", "/api/credits", nil, a.cookie), 401)
	requireStatus(t, a.request(t, "POST", "/api/tools/detect", gin.H{"text": "private"}, a.cookie), 401)
	other := a.secondUser(t)
	session, err := auth.VerifyToken(other.Value)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := a.h.DB.Exec(`DELETE FROM users WHERE id=?`, session.UserID); err != nil {
		t.Fatal(err)
	}
	requireStatus(t, a.request(t, "GET", "/api/auth/me", nil, other), 401)
	a.requireBalance(t, 15)
}

func TestUserDataCannotBeReadByAnotherAccount(t *testing.T) {
	a := newTestApp(t, 15)
	other := a.secondUser(t)
	fileID, err := a.h.Storage.Save(a.user, []byte("private result"), "image/png", "result:test")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := a.h.DB.Exec(`INSERT INTO generation_jobs(id,user_id,tool,status,params,result_files)
		VALUES('private-job',?,'headshot','succeeded','{}','[]')`, a.user); err != nil {
		t.Fatal(err)
	}
	for _, path := range []string{"/api/files/" + fileID, "/api/tools/headshot/private-job"} {
		requireStatus(t, a.request(t, "GET", path, nil, a.cookie), 200)
		requireStatus(t, a.request(t, "GET", path, nil, other), 404)
	}
	list := a.request(t, "GET", "/api/tools/headshot?userId="+a.user, nil, other)
	requireStatus(t, list, 200)
	var jobs struct{ Jobs []json.RawMessage }
	if err := json.Unmarshal(list.Body.Bytes(), &jobs); err != nil || len(jobs.Jobs) != 0 {
		t.Fatalf("another account's jobs leaked: %s", list.Body)
	}
	ledger := a.request(t, "GET", "/api/credits?userId="+a.user, nil, other)
	requireStatus(t, ledger, 200)
	var credits struct {
		Balance int
		Ledger  []json.RawMessage
	}
	if err := json.Unmarshal(ledger.Body.Bytes(), &credits); err != nil || credits.Balance != 0 || len(credits.Ledger) != 0 {
		t.Fatalf("another account's credits leaked: %s", ledger.Body)
	}
	a.requireBalance(t, 15)
}

func TestBrowserWritesRequireSameOrigin(t *testing.T) {
	a := newTestApp(t, 15)
	for _, tc := range []struct {
		origin, fetchSite string
		want              int
	}{
		{"http://localhost:3000", "same-origin", 200},
		{"https://malicious.example", "cross-site", 403},
		{"http://localhost:3001", "same-site", 403},
		{"http://localhost:3000.malicious.example", "cross-site", 403},
		{"null", "cross-site", 403},
		{"", "cross-site", 403},
		{"", "", 200}, // non-browser API client
	} {
		req := httptest.NewRequest("POST", "/api/tools/detect", strings.NewReader(`{"text":"Sample text"}`))
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("Origin", tc.origin)
		req.Header.Set("Sec-Fetch-Site", tc.fetchSite)
		req.AddCookie(a.cookie)
		out := httptest.NewRecorder()
		a.router.ServeHTTP(out, req)
		requireStatus(t, out, tc.want)
	}
	// Login and signup are protected too: a hostile site cannot log the victim
	// into an attacker's account. Webhooks still reach signature verification.
	for path, want := range map[string]int{"/api/auth/login": 403, "/api/auth/signup": 403, "/api/webhooks/creem": 401} {
		req := httptest.NewRequest("POST", path, strings.NewReader(`{}`))
		req.Header.Set("Origin", "https://malicious.example")
		out := httptest.NewRecorder()
		a.router.ServeHTTP(out, req)
		requireStatus(t, out, want)
	}
	a.requireBalance(t, 15)
}
