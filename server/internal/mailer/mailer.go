// Package mailer sends transactional verification mail through Resend.
package mailer

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/mail"
	"net/url"
	"strings"
	"time"

	"novatools/server/internal/config"
)

// VerificationSender is nil unless all mail settings are usable. The API then
// closes signup instead of creating accounts that cannot receive a bonus.
func VerificationSender(cfg *config.Config) func(string, string) error {
	from, err := mail.ParseAddress(cfg.EmailFrom)
	site, siteErr := url.Parse(cfg.SiteURL)
	if cfg.ResendAPIKey == "" || err != nil || strings.ContainsAny(cfg.EmailFrom, "\r\n") || siteErr != nil || site.Host == "" || (site.Scheme != "https" && (cfg.IsProd || site.Scheme != "http")) || site.User != nil || site.RawQuery != "" || site.Fragment != "" || (site.Path != "" && site.Path != "/") {
		return nil
	}
	client := &http.Client{Timeout: 15 * time.Second, CheckRedirect: func(_ *http.Request, _ []*http.Request) error { return http.ErrUseLastResponse }}
	return func(email, link string) error {
		body, err := json.Marshal(map[string]any{"from": from.String(), "to": []string{email}, "subject": "Yanceva — Verify your email / 验证邮箱", "text": "Verify your email to receive your one-time 15-credit signup bonus. This link expires in 24 hours.\n验证邮箱后领取一次性 15 积分赠送，链接 24 小时内有效。\n\n" + link + "\n\nIf you did not request this, ignore this email. 如非本人操作，请忽略此邮件。"})
		if err != nil {
			return err
		}
		req, err := http.NewRequest(http.MethodPost, "https://api.resend.com/emails", bytes.NewReader(body))
		if err != nil {
			return err
		}
		req.Header.Set("Authorization", "Bearer "+cfg.ResendAPIKey)
		req.Header.Set("Content-Type", "application/json")
		res, err := client.Do(req)
		if err != nil {
			return errors.New("verification email service unavailable")
		}
		defer res.Body.Close()
		if res.StatusCode != http.StatusOK && res.StatusCode != http.StatusCreated {
			return fmt.Errorf("verification email service returned HTTP %d", res.StatusCode)
		}
		var sent struct {
			ID string `json:"id"`
		}
		if err := json.NewDecoder(io.LimitReader(res.Body, 64<<10)).Decode(&sent); err != nil || sent.ID == "" {
			return errors.New("verification email service did not confirm delivery acceptance")
		}
		return nil
	}
}
