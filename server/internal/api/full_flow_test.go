package api

import (
	"encoding/base64"
	"encoding/json"
	"fmt"
	"image"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
)

// Exercise configured-provider handlers, real image preprocessing/storage,
// asynchronous portrait jobs and the wallet together. Only the upstream HTTP
// responses are simulated; no paid network calls are made.
func TestConfiguredToolsCompleteAndChargeExactlyOnce(t *testing.T) {
	a := newTestApp(t, 200)
	a.h.CFG.IsProd = true
	a.h.CFG.OpenAIKey, a.h.CFG.OpenAIBaseURL = "text-key", "https://text-provider.example"
	a.h.CFG.TextModel, a.h.CFG.VisionModel = "text-model", "vision-model"
	a.h.CFG.ReplicateToken = "image-key"
	encoded := testImage(t)
	png, _ := base64.StdEncoding.DecodeString(encoded)
	transport := http.DefaultTransport
	t.Cleanup(func() { http.DefaultTransport = transport })
	http.DefaultTransport = roundTripFunc(func(r *http.Request) (*http.Response, error) {
		out := httptest.NewRecorder()
		out.Header().Set("Content-Type", "application/json")
		switch r.URL.Host {
		case "text-provider.example":
			if r.Header.Get("Authorization") != "Bearer text-key" || r.URL.Path != "/chat/completions" {
				t.Errorf("unexpected text provider request: %s", r.URL)
			}
			var request struct {
				Model    string
				Messages []struct{ Content json.RawMessage }
			}
			if err := json.NewDecoder(r.Body).Decode(&request); err != nil || len(request.Messages) == 0 {
				t.Errorf("invalid provider request: %v", err)
				http.Error(out, "invalid request", 400)
				return out.Result(), nil
			}
			var prompt string
			vision := json.Unmarshal(request.Messages[len(request.Messages)-1].Content, &prompt) != nil
			content := "A natural factual rewrite."
			if vision {
				if request.Model != "vision-model" {
					t.Errorf("vision request used model %q", request.Model)
				}
				content = `{"score":90,"verdict":"pass","issues":[],"summary":"Sample image checked."}`
			} else {
				if request.Model != "text-model" {
					t.Errorf("text request used model %q", request.Model)
				}
				switch {
				case strings.HasPrefix(prompt, "Estimate AI"):
					content = `{"score":25,"verdict":"human","sentences":[{"text":"Sample text.","aiProbability":25}],"notes":"Estimate only."}`
				case strings.HasPrefix(prompt, "Act as a DTC"):
					content = `{"results":[{"platform":"instagram","variants":[{"text":"One"},{"text":"Two"},{"text":"Three"},{"text":"Four"},{"text":"Five"}]}]}`
				case strings.HasPrefix(prompt, "You are a recruiter"):
					content = `{"atsScore":80,"keywordMatchScore":75,"issues":[],"missingKeywords":[],"matchedKeywords":["Go"],"optimizedResume":"# Factual resume","changesSummary":["Clearer wording"]}`
				case strings.HasPrefix(prompt, "Draft privacy"):
					content = `{"privacyPolicy":"# Privacy draft","termsOfService":"# Terms draft"}`
				}
			}
			json.NewEncoder(out).Encode(gin.H{"choices": []gin.H{{"message": gin.H{"content": content}}}})
		case "api.replicate.com":
			if r.Header.Get("Authorization") != "Bearer image-key" {
				t.Error("image provider token was not forwarded")
			}
			if r.Method == "POST" {
				json.NewEncoder(out).Encode(gin.H{"id": "prediction-1", "status": "starting"})
			} else {
				json.NewEncoder(out).Encode(gin.H{"id": "prediction-1", "status": "succeeded", "output": "https://image-provider.example/result.png"})
			}
		case "image-provider.example":
			out.Header().Set("Content-Type", "image/png")
			out.Write(png)
		default:
			t.Errorf("unexpected external request: %s", r.URL)
			http.Error(out, "unexpected upstream", 502)
		}
		return out.Result(), nil
	})
	imageBody := gin.H{"imageBase64": encoded, "mimeType": "image/png", "marketplace": "amazon"}
	cases := []struct {
		method, tool string
		body         any
		cost         int64
	}{
		{"POST", "detect", gin.H{"text": "Sample text."}, 1},
		{"POST", "humanize", gin.H{"text": "Sample text."}, 2},
		{"POST", "copy", gin.H{"productName": "Nova", "productDescription": "AI tools", "platforms": []string{"instagram"}}, 1},
		{"POST", "resume", gin.H{"resume": strings.Repeat("Factual Go work experience. ", 4), "jobDescription": "Seeking an experienced Go developer."}, 10},
		{"POST", "policy", gin.H{"companyName": "Nova", "siteType": "saas", "dataCollected": []string{"account"}, "jurisdictions": []string{"gdpr"}}, 5},
		{"POST", "compliance", imageBody, 1},
		{"POST", "remove-bg", imageBody, 1},
		{"PUT", "compliance", imageBody, 1},
		{"POST", "headshot", gin.H{"images": []gin.H{{"base64": encoded, "mimeType": "image/png"}}, "style": "corporate"}, 100},
	}
	balance := int64(200)
	for _, tc := range cases {
		t.Run(tc.method+"/"+tc.tool, func(t *testing.T) {
			r := a.request(t, tc.method, "/api/tools/"+tc.tool, tc.body, a.cookie)
			requireStatus(t, r, 200)
			var response struct {
				Mock         bool
				CreditsSpent int64
				ImageURL     string
				JobID        string
			}
			if err := json.Unmarshal(r.Body.Bytes(), &response); err != nil || response.Mock || response.CreditsSpent != tc.cost {
				t.Fatalf("incorrect configured response: %s", r.Body)
			}
			balance -= tc.cost
			a.requireBalance(t, balance)
			files := []string{}
			if response.ImageURL != "" {
				files = append(files, response.ImageURL)
			}
			if response.JobID != "" {
				deadline := time.Now().Add(10 * time.Second)
				for {
					status := a.request(t, "GET", "/api/tools/headshot/"+response.JobID, nil, a.cookie)
					requireStatus(t, status, 200)
					var result struct{ Job headshotJob }
					if err := json.Unmarshal(status.Body.Bytes(), &result); err != nil {
						t.Fatal(err)
					}
					if result.Job.Status == "succeeded" {
						files = result.Job.Images
						if len(files) != 8 {
							t.Fatalf("expected eight portraits: %s", status.Body)
						}
						break
					}
					if result.Job.Status == "failed" || time.Now().After(deadline) {
						t.Fatalf("portrait job did not finish: %s", status.Body)
					}
					time.Sleep(10 * time.Millisecond)
				}
				a.requireBalance(t, balance) // polling and async work never debit again
			}
			for _, file := range files {
				r := a.request(t, "GET", file, nil, a.cookie)
				requireStatus(t, r, 200)
				if _, _, err := image.Decode(r.Body); err != nil {
					t.Fatalf("result is not a downloadable image: %v", err)
				}
			}
		})
	}
	var debits int
	if err := a.h.DB.QueryRow(`SELECT COUNT(*) FROM credit_ledger WHERE user_id=? AND reason='tool_usage'`, a.user).Scan(&debits); err != nil || debits != len(cases) {
		t.Fatalf("expected one debit per run; got %d, error=%v", debits, err)
	}
}

func TestRefundFailureDoesNotClaimCreditsWereReturned(t *testing.T) {
	a := newTestApp(t, 15)
	a.h.CFG.OpenAIKey = "text-key"
	provider := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		io.WriteString(w, `{"choices":[]}`)
	}))
	defer provider.Close()
	a.h.CFG.OpenAIBaseURL = provider.URL
	trigger := `CREATE TRIGGER reject_refunds BEFORE INSERT ON credit_ledger
		WHEN NEW.reason='refund' BEGIN SELECT RAISE(FAIL,'refund storage unavailable'); END;`
	if a.h.CFG.DBDriver == "mysql" {
		trigger = `CREATE TRIGGER reject_refunds BEFORE INSERT ON credit_ledger FOR EACH ROW
			BEGIN IF NEW.reason='refund' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='refund storage unavailable'; END IF; END`
	}
	if _, err := a.h.DB.Exec(trigger); err != nil {
		t.Fatal(err)
	}
	r := a.request(t, "POST", "/api/tools/detect", gin.H{"text": "Sample text."}, a.cookie)
	requireStatus(t, r, 502)
	if !strings.Contains(r.Body.String(), "REFUND_PENDING") || strings.Contains(r.Body.String(), "have been refunded") {
		t.Fatalf("refund failure was misreported: %s", r.Body)
	}
	a.requireBalance(t, 14)
}

func TestUnusableImageOutputsRefundCredits(t *testing.T) {
	encoded := testImage(t)
	png, _ := base64.StdEncoding.DecodeString(encoded)
	for _, output := range []string{"<html>upstream error</html>", string(png[:len(png)/2])} {
		t.Run(fmt.Sprintf("output-%d-bytes", len(output)), func(t *testing.T) {
			a := newTestApp(t, 200)
			a.h.CFG.ReplicateToken = "image-key"
			transport := http.DefaultTransport
			t.Cleanup(func() { http.DefaultTransport = transport })
			http.DefaultTransport = roundTripFunc(func(r *http.Request) (*http.Response, error) {
				out := httptest.NewRecorder()
				if r.URL.Host == "api.replicate.com" {
					json.NewEncoder(out).Encode(gin.H{"id": "prediction-1", "status": "succeeded", "output": "https://image-provider.example/result.png"})
				} else {
					io.WriteString(out, output)
				}
				return out.Result(), nil
			})
			r := a.request(t, "POST", "/api/tools/remove-bg", gin.H{"imageBase64": encoded, "mimeType": "image/png"}, a.cookie)
			requireStatus(t, r, 502)
			a.requireBalance(t, 200)
			r = a.request(t, "POST", "/api/tools/headshot", gin.H{"images": []gin.H{{"base64": encoded, "mimeType": "image/png"}}, "style": "corporate"}, a.cookie)
			requireStatus(t, r, 200)
			var response struct{ JobID string }
			if err := json.Unmarshal(r.Body.Bytes(), &response); err != nil {
				t.Fatal(err)
			}
			deadline := time.Now().Add(10 * time.Second)
			for {
				job, err := a.h.readJob(a.user, response.JobID)
				if err != nil {
					t.Fatal(err)
				}
				if job.Status == "failed" {
					break
				}
				if job.Status == "succeeded" || time.Now().After(deadline) {
					t.Fatalf("unusable output was not rejected: %+v", job)
				}
				time.Sleep(10 * time.Millisecond)
			}
			a.requireBalance(t, 200)
			var count int
			if err := a.h.DB.QueryRow(`SELECT COUNT(*) FROM files WHERE purpose LIKE 'result:%'`).Scan(&count); err != nil || count != 0 {
				t.Fatalf("unusable files were saved: count=%d, error=%v", count, err)
			}
		})
	}
}

func TestIncompleteCompletionsRefundCredits(t *testing.T) {
	a := newTestApp(t, 15)
	a.h.CFG.OpenAIKey = "text-key"
	provider := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		io.WriteString(w, `{"choices":[{"finish_reason":"length","message":{"content":"Only the beginning of the rewrite"}}]}`)
	}))
	defer provider.Close()
	a.h.CFG.OpenAIBaseURL = provider.URL
	r := a.request(t, "POST", "/api/tools/humanize", gin.H{"text": "A complete factual paragraph."}, a.cookie)
	requireStatus(t, r, 502)
	a.requireBalance(t, 15)
}

func TestPaidHeadshotCannotResumeAsDemoWithoutProvider(t *testing.T) {
	a := newTestApp(t, 200)
	spend, err := a.h.Credits.Spend(a.user, CostHeadshot, "headshot", nil)
	if err != nil {
		t.Fatal(err)
	}
	encoded := testImage(t)
	data, _ := base64.StdEncoding.DecodeString(encoded)
	ref, err := a.h.Storage.Save(a.user, data, "image/png", "headshot_input")
	if err != nil {
		t.Fatal(err)
	}
	params, _ := json.Marshal(headshotParams{Style: "corporate", References: []string{ref}, SpendID: spend.ID})
	if _, err := a.h.DB.Exec(`INSERT INTO generation_jobs(id,user_id,tool,status,params,result_files,credits_charged) VALUES('paid-job',?,'headshot','generating',?,'[]',?)`, a.user, string(params), CostHeadshot); err != nil {
		t.Fatal(err)
	}
	a.h.generateHeadshots(a.user, "paid-job")
	job, err := a.h.readJob(a.user, "paid-job")
	if err != nil || job.Status != "failed" || len(job.Images) != 0 {
		t.Fatalf("paid job fell back to demo: job=%+v, error=%v", job, err)
	}
	a.requireBalance(t, 200)
}
