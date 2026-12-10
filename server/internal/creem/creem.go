// Package creem ports src/lib/creem.ts: checkout session creation and
// HMAC-SHA256 webhook signature verification.
package creem

import (
	"bytes"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"novatools/server/internal/config"
)

type Client struct {
	cfg  *config.Config
	HTTP *http.Client
}

func New(cfg *config.Config) *Client {
	return &Client{cfg: cfg, HTTP: &http.Client{Timeout: 30 * time.Second}}
}

type CheckoutSession struct {
	ID          string `json:"id"`
	CheckoutURL string `json:"checkout_url"`
}

// CreateCheckout POSTs /v1/checkouts with metadata {userId, packId, credits}.
func (c *Client) CreateCheckout(packID, productID, userID, email, successURL string, credits int) (*CheckoutSession, error) {
	if c.cfg.CreemAPIKey == "" {
		return nil, errors.New("CREEM_API_KEY is not configured")
	}
	if productID == "" {
		return nil, fmt.Errorf("product id missing for pack %s", packID)
	}
	body := map[string]any{
		"product_id":  productID,
		"units":       1,
		"request_id":  fmt.Sprintf("pack:%s:user:%s:%d", packID, userID, time.Now().UnixMilli()),
		"success_url": successURL,
		"metadata": map[string]any{
			"userId":  userID,
			"packId":  packID,
			"credits": credits,
		},
	}
	if email != "" {
		body["customer"] = map[string]any{"email": email}
	}
	buf, _ := json.Marshal(body)
	req, err := http.NewRequest(http.MethodPost, c.cfg.CreemAPIBase()+"/v1/checkouts", bytes.NewReader(buf))
	if err != nil {
		return nil, err
	}
	req.Header.Set("x-api-key", c.cfg.CreemAPIKey)
	req.Header.Set("Content-Type", "application/json")

	resp, err := c.HTTP.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 300 {
		var raw bytes.Buffer
		_, _ = raw.ReadFrom(io.LimitReader(resp.Body, 64<<10))
		return nil, fmt.Errorf("Creem checkout failed (%d): %.500s", resp.StatusCode, raw.String())
	}
	var session CheckoutSession
	if err := json.NewDecoder(resp.Body).Decode(&session); err != nil {
		return nil, err
	}
	checkoutURL, err := url.Parse(session.CheckoutURL)
	if err != nil || session.ID == "" || checkoutURL.Scheme != "https" || checkoutURL.User != nil ||
		(checkoutURL.Port() != "" && checkoutURL.Port() != "443") ||
		(checkoutURL.Hostname() != "creem.io" && !strings.HasSuffix(checkoutURL.Hostname(), ".creem.io")) {
		return nil, errors.New("Creem returned an invalid checkout session")
	}
	return &session, nil
}

// VerifyWebhookSignature checks the creem-signature header (HMAC-SHA256 hex
// of the raw body, keyed with CREEM_WEBHOOK_SECRET) in constant time.
func VerifyWebhookSignature(rawBody, signature, secret string) bool {
	if secret == "" || signature == "" {
		return false
	}
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(rawBody))
	expected := hex.EncodeToString(mac.Sum(nil))
	return hmac.Equal([]byte(expected), []byte(signature))
}
