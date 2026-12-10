package mailer

import (
	"encoding/json"
	"io"
	"net/http"
	"strings"
	"testing"

	"novatools/server/internal/config"
)

type mailTransport func(*http.Request) (*http.Response, error)

func (f mailTransport) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }

func TestVerificationMailRequestAndProviderFailures(t *testing.T) {
	original := http.DefaultTransport
	t.Cleanup(func() { http.DefaultTransport = original })
	cfg := &config.Config{ResendAPIKey: "isolated-test-key", EmailFrom: "Yanceva <verify@yanceva.com>", SiteURL: "https://yanceva.com", IsProd: true}
	for _, tc := range []struct {
		name    string
		status  int
		body    string
		wantErr bool
	}{
		{"accepted", 200, `{"id":"test-mail"}`, false},
		{"provider failure", 503, `{"error":"secret-provider-details"}`, true},
		{"redirect", 302, ``, true},
		{"missing receipt", 200, `{}`, true},
		{"invalid response", 200, `not-json`, true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			calls := 0
			http.DefaultTransport = mailTransport(func(r *http.Request) (*http.Response, error) {
				calls++
				if r.URL.String() != "https://api.resend.com/emails" || r.Method != "POST" || r.Header.Get("Authorization") != "Bearer isolated-test-key" {
					t.Fatal("wrong mail request")
				}
				var payload struct {
					From    string
					To      []string
					Subject string
					Text    string
				}
				if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
					t.Fatal(err)
				}
				if len(payload.To) != 1 || payload.To[0] != "recipient@example.com" || !strings.Contains(payload.Text, "https://yanceva.com/verify-email#test-token") {
					t.Fatal(payload)
				}
				return &http.Response{StatusCode: tc.status, Header: http.Header{"Location": []string{"https://other.invalid"}}, Body: io.NopCloser(strings.NewReader(tc.body)), Request: r}, nil
			})
			send := VerificationSender(cfg)
			if send == nil {
				t.Fatal("sender unexpectedly disabled")
			}
			err := send("recipient@example.com", "https://yanceva.com/verify-email#test-token")
			if (err != nil) != tc.wantErr || calls != 1 {
				t.Fatal(err, calls)
			}
			if err != nil && strings.Contains(err.Error(), "secret-provider-details") {
				t.Fatal("provider response exposed")
			}
		})
	}
}

func TestVerificationMailRequiresUsableConfiguration(t *testing.T) {
	for _, cfg := range []*config.Config{
		{},
		{ResendAPIKey: "test", EmailFrom: "invalid", SiteURL: "https://yanceva.com"},
		{ResendAPIKey: "test", EmailFrom: "verify@yanceva.com", SiteURL: "http://yanceva.com", IsProd: true},
		{ResendAPIKey: "test", EmailFrom: "verify@yanceva.com", SiteURL: "https://yanceva.com/nested"},
	} {
		if VerificationSender(cfg) != nil {
			t.Fatal("invalid mail settings enabled registration")
		}
	}
}
