package api

import (
	"encoding/json"
	"errors"
	"net/url"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
)

func TestVerificationRequiredBeforeSignupBonus(t *testing.T) {
	a := newTestApp(t, 0)
	var link string
	a.h.SendVerification = func(email, u string) error {
		if email != "verify@example.com" {
			t.Fatal(email)
		}
		link = u
		return nil
	}
	body := gin.H{"email": "verify@example.com", "password": "test-password-123"}
	r := a.request(t, "POST", "/api/auth/signup", body, nil)
	requireStatus(t, r, 200)
	cookie := r.Result().Cookies()[0]
	var id string
	if err := a.h.DB.QueryRow(`SELECT id FROM users WHERE email=?`, "verify@example.com").Scan(&id); err != nil {
		t.Fatal(err)
	}
	balance, _ := a.h.Credits.GetBalance(id)
	if balance != 0 {
		t.Fatal("unverified signup received credits", balance)
	}
	me := a.request(t, "GET", "/api/auth/me", nil, cookie)
	if !strings.Contains(me.Body.String(), `"emailVerified":false`) {
		t.Fatal(me.Body)
	}
	u, err := url.Parse(link)
	if err != nil || u.Host != "localhost:3000" || u.Path != "/verify-email" {
		t.Fatal(link, err)
	}
	token := u.Fragment
	if len(token) != 64 {
		t.Fatal("missing verification token")
	}
	var stored string
	if err = a.h.DB.QueryRow(`SELECT token_hash FROM email_verifications WHERE user_id=?`, id).Scan(&stored); err != nil || stored == token {
		t.Fatal("raw token persisted", err)
	}
	for i := 0; i < 2; i++ {
		requireStatus(t, a.request(t, "POST", "/api/auth/verify-email", gin.H{"token": token}, nil), 200)
	}
	balance, _ = a.h.Credits.GetBalance(id)
	if balance != 15 {
		t.Fatal("verification bonus", balance)
	}
	me = a.request(t, "GET", "/api/auth/me", nil, cookie)
	if !strings.Contains(me.Body.String(), `"emailVerified":true`) {
		t.Fatal(me.Body)
	}
	var entries int
	if err = a.h.DB.QueryRow(`SELECT COUNT(*) FROM credit_ledger WHERE user_id=? AND reason='signup_bonus'`, id).Scan(&entries); err != nil || entries != 1 {
		t.Fatal(entries, err)
	}
	requireStatus(t, a.request(t, "POST", "/api/auth/resend-verification", nil, cookie), 200)
}

func TestVerificationResendRotatesExpiredTokenAndRateLimits(t *testing.T) {
	a := newTestApp(t, 0)
	var links []string
	a.h.SendVerification = func(_, link string) error { links = append(links, link); return nil }
	r := a.request(t, "POST", "/api/auth/signup", gin.H{"email": "resend@example.com", "password": "test-password-123"}, nil)
	requireStatus(t, r, 200)
	cookie := r.Result().Cookies()[0]
	first, _ := url.Parse(links[0])
	requireStatus(t, a.request(t, "POST", "/api/auth/resend-verification", nil, nil), 401)
	requireStatus(t, a.request(t, "POST", "/api/auth/resend-verification", nil, cookie), 429)
	if _, err := a.h.DB.Exec(`UPDATE email_verifications SET expires_at=?,sent_at=?`, time.Now().Unix()-1, time.Now().Unix()-61); err != nil {
		t.Fatal(err)
	}
	requireStatus(t, a.request(t, "POST", "/api/auth/verify-email", gin.H{"token": first.Fragment}, nil), 400)
	requireStatus(t, a.request(t, "POST", "/api/auth/resend-verification", nil, cookie), 200)
	second, _ := url.Parse(links[1])
	if second.Fragment == first.Fragment {
		t.Fatal("token was reused")
	}
	requireStatus(t, a.request(t, "POST", "/api/auth/verify-email", gin.H{"token": first.Fragment}, nil), 400)
	requireStatus(t, a.request(t, "POST", "/api/auth/verify-email", gin.H{"token": second.Fragment}, nil), 200)
}

func TestSignupClosedWithoutMailAndDeliveryFailureIsRetryable(t *testing.T) {
	a := newTestApp(t, 0)
	a.h.SendVerification = nil
	body := gin.H{"email": "delivery@example.com", "password": "test-password-123"}
	requireStatus(t, a.request(t, "POST", "/api/auth/signup", body, nil), 503)
	var count int
	if err := a.h.DB.QueryRow(`SELECT COUNT(*) FROM users WHERE email='delivery@example.com'`).Scan(&count); err != nil || count != 0 {
		t.Fatal(count, err)
	}
	a.h.SendVerification = func(_, _ string) error { return errors.New("mail unavailable") }
	r := a.request(t, "POST", "/api/auth/signup", body, nil)
	requireStatus(t, r, 200)
	var response struct {
		EmailSent bool
		User      struct{ Credits int }
	}
	if err := json.Unmarshal(r.Body.Bytes(), &response); err != nil || response.EmailSent || response.User.Credits != 0 {
		t.Fatal(r.Body, err)
	}
	cookie := r.Result().Cookies()[0]
	if _, err := a.h.DB.Exec(`UPDATE email_verifications SET sent_at=0`); err != nil {
		t.Fatal(err)
	}
	requireStatus(t, a.request(t, "POST", "/api/auth/resend-verification", nil, cookie), 502)
}

func TestVerificationGrantIsAtomicAndConcurrentReplayDoesNotDoubleGrant(t *testing.T) {
	a := newTestApp(t, 0)
	var link string
	a.h.SendVerification = func(_, u string) error { link = u; return nil }
	requireStatus(t, a.request(t, "POST", "/api/auth/signup", gin.H{"email": "atomic@example.com", "password": "test-password-123"}, nil), 200)
	u, _ := url.Parse(link)
	trigger := `CREATE TRIGGER reject_bonus BEFORE INSERT ON credit_ledger WHEN NEW.reason='signup_bonus' BEGIN SELECT RAISE(FAIL,'bonus unavailable'); END;`
	if a.h.CFG.DBDriver == "mysql" {
		trigger = `CREATE TRIGGER reject_bonus BEFORE INSERT ON credit_ledger FOR EACH ROW BEGIN IF NEW.reason='signup_bonus' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='bonus unavailable'; END IF; END`
	}
	if _, err := a.h.DB.Exec(trigger); err != nil {
		t.Fatal(err)
	}
	requireStatus(t, a.request(t, "POST", "/api/auth/verify-email", gin.H{"token": u.Fragment}, nil), 500)
	var verified *int64
	if err := a.h.DB.QueryRow(`SELECT verified_at FROM email_verifications`).Scan(&verified); err != nil || verified != nil {
		t.Fatal("verification committed without bonus", verified, err)
	}
	if _, err := a.h.DB.Exec(`DROP TRIGGER reject_bonus`); err != nil {
		t.Fatal(err)
	}
	var wg sync.WaitGroup
	for i := 0; i < 5; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			r := a.request(t, "POST", "/api/auth/verify-email", gin.H{"token": u.Fragment}, nil)
			if r.Code != 200 {
				t.Error(r.Code, r.Body)
			}
		}()
	}
	wg.Wait()
	var balance int
	if err := a.h.DB.QueryRow(`SELECT credit_balance FROM users WHERE email='atomic@example.com'`).Scan(&balance); err != nil || balance != 15 {
		t.Fatal(balance, err)
	}
}

func TestLegacyBonusIsNotGrantedAgainOnVerification(t *testing.T) {
	a := newTestApp(t, 15)
	var link string
	a.h.SendVerification = func(_, u string) error { link = u; return nil }
	requireStatus(t, a.request(t, "POST", "/api/auth/resend-verification", nil, a.cookie), 200)
	u, _ := url.Parse(link)
	requireStatus(t, a.request(t, "POST", "/api/auth/verify-email", gin.H{"token": u.Fragment}, nil), 200)
	a.requireBalance(t, 15)
}
