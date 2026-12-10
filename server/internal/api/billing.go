package api

import (
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"math"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"novatools/server/internal/auth"
	"novatools/server/internal/creem"
)

type pack struct {
	ID       string  `json:"id"`
	Name     string  `json:"name"`
	Credits  int     `json:"credits"`
	Price    float64 `json:"priceUsd"`
	Featured bool    `json:"featured"`
}

var packs = []pack{{"starter", "Starter", 100, 5.9, false}, {"pro", "Pro", 400, 14.9, true}, {"business", "Business", 1500, 39, false}}

func findPack(id string) (pack, bool) {
	for _, p := range packs {
		if p.ID == id {
			return p, true
		}
	}
	return pack{}, false
}
func (h *Handlers) packCatalog(c *gin.Context) {
	configured := h.CFG.CreemAPIKey != "" && h.CFG.CreemWebhookSecrt != ""
	for _, p := range packs {
		configured = configured && h.CFG.PackProductID(p.ID) != ""
	}
	c.JSON(200, gin.H{"packs": packs, "currency": "USD", "site": "Yanceva", "configured": configured})
}
func (h *Handlers) checkout(c *gin.Context) {
	var body struct {
		PackID string `json:"packId" binding:"required"`
	}
	if !bind(c, &body) {
		return
	}
	p, ok := findPack(body.PackID)
	if !ok {
		fail(c, 400, "Unknown credit pack")
		return
	}
	product := h.CFG.PackProductID(p.ID)
	if h.CFG.CreemAPIKey == "" || h.CFG.CreemWebhookSecrt == "" || product == "" {
		fail(c, 503, "Payments are not configured yet. Contact support.", "PAYMENTS_NOT_CONFIGURED")
		return
	}
	user := auth.From(c)
	checkout, err := h.Creem.CreateCheckout(p.ID, product, user.UserID, user.Email, strings.TrimRight(h.CFG.SiteURL, "/")+"/billing/success?pack="+p.ID, p.Credits)
	if err != nil {
		log.Printf("checkout: %v", err)
		fail(c, 502, "Could not create checkout")
		return
	}
	c.JSON(200, gin.H{"checkoutId": checkout.ID, "checkoutUrl": checkout.CheckoutURL})
}

type paymentEvent struct {
	ID     string `json:"id"`
	Type   string `json:"eventType"`
	Object struct {
		ID       string `json:"id"`
		Status   string `json:"status"`
		Mode     string `json:"mode"`
		Units    int    `json:"units"`
		Metadata struct {
			UserID string `json:"userId"`
			PackID string `json:"packId"`
		} `json:"metadata"`
		Order struct {
			ID       string `json:"id"`
			Product  string `json:"product"`
			Status   string `json:"status"`
			Currency string `json:"currency"`
		} `json:"order"`
		Checkout struct {
			ID string `json:"id"`
		} `json:"checkout"`
		RefundAmount int64 `json:"refund_amount"`
		Transaction  struct {
			Order      string `json:"order"`
			AmountPaid int64  `json:"amount_paid"`
		} `json:"transaction"`
	} `json:"object"`
}

func (h *Handlers) creemWebhook(c *gin.Context) {
	raw, err := io.ReadAll(io.LimitReader(c.Request.Body, (1<<20)+1))
	if err != nil || len(raw) > 1<<20 {
		fail(c, 400, "Invalid webhook body")
		return
	}
	if !creem.VerifyWebhookSignature(string(raw), c.GetHeader("creem-signature"), h.CFG.CreemWebhookSecrt) {
		fail(c, 401, "Invalid signature")
		return
	}
	var event paymentEvent
	if json.Unmarshal(raw, &event) != nil || event.ID == "" || event.Type == "" {
		fail(c, 400, "Missing event id/type")
		return
	}
	dedup, err := h.applyPayment(event, string(raw))
	if err != nil {
		log.Printf("payment event=%s: %v", event.ID, err)
		fail(c, 500, "Payment event could not be processed; retry later")
		return
	}
	c.JSON(200, gin.H{"ok": true, "dedup": dedup})
}

// The event gate, ledger entry and cached balance commit together. A crash or
// out-of-order refund leaves the event retryable, never silently acknowledged.
func (h *Handlers) applyPayment(e paymentEvent, raw string) (bool, error) {
	tx, err := h.DB.Begin()
	if err != nil {
		return false, err
	}
	defer tx.Rollback()
	inserted, err := tx.Exec(`INSERT INTO webhook_events(id,event_type,payload)
		SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM webhook_events WHERE id=?)`, e.ID, e.Type, raw, e.ID)
	if err != nil {
		return false, err
	}
	n, err := inserted.RowsAffected()
	if err != nil {
		return false, err
	}
	if n == 0 {
		return true, tx.Commit()
	}
	user, reason, ref := "", "", ""
	var delta int64
	meta := gin.H{}
	switch e.Type {
	case "checkout.completed":
		p, ok := findPack(e.Object.Metadata.PackID)
		if !ok || e.Object.Metadata.UserID == "" || e.Object.ID == "" {
			return false, errors.New("missing purchase metadata")
		}
		if e.Object.Status != "completed" || e.Object.Order.ID == "" || e.Object.Order.Status != "paid" ||
			e.Object.Order.Currency != "USD" || e.Object.Units != 1 || h.CFG.PackProductID(p.ID) == "" ||
			e.Object.Order.Product != h.CFG.PackProductID(p.ID) || !h.paymentModeMatches(e.Object.Mode) {
			return false, errors.New("purchase does not match the configured product, environment or payment status")
		}
		user, reason, ref, delta = e.Object.Metadata.UserID, "purchase", "checkout:"+e.Object.ID, int64(p.Credits)
		meta = gin.H{"packId": p.ID, "checkoutId": e.Object.ID, "orderId": e.Object.Order.ID, "priceUsd": p.Price}
	case "refund.created":
		if e.Object.Status != "succeeded" || !h.paymentModeMatches(e.Object.Mode) {
			return false, errors.New("refund is not successful or belongs to another environment")
		}
		order, checkout := e.Object.Transaction.Order, e.Object.Checkout.ID
		if order == "" && checkout == "" {
			return false, errors.New("missing refund order reference")
		}
		var purchaseID string
		var purchased int64
		err := tx.QueryRow(`SELECT id,user_id,delta FROM credit_ledger WHERE reason='purchase' AND ((?<>'' AND meta->>'$.orderId'=?) OR (?<>'' AND meta->>'$.checkoutId'=?)) LIMIT 1`, order, order, checkout, checkout).Scan(&purchaseID, &user, &purchased)
		if err != nil {
			return false, fmt.Errorf("find refunded purchase: %w", err)
		}
		if e.Object.ID == "" || e.Object.RefundAmount <= 0 || e.Object.Transaction.AmountPaid <= 0 {
			return false, errors.New("invalid refund amounts")
		}
		// Revoke each successful refund proportionally and cap the total at the
		// original grant. This also handles multiple partial refunds.
		var revoked int64
		if err := tx.QueryRow(`SELECT COALESCE(SUM(-delta),0) FROM credit_ledger WHERE reason='revoke' AND meta->>'$.originalEntry'=?`, purchaseID).Scan(&revoked); err != nil {
			return false, err
		}
		amount := min(purchased-revoked, int64(math.Ceil(float64(purchased)*float64(e.Object.RefundAmount)/float64(e.Object.Transaction.AmountPaid))))
		reason, ref, delta = "revoke", "creem-refund:"+e.Object.ID, -max(0, amount)
		meta = gin.H{"originalEntry": purchaseID, "orderId": order, "checkoutId": checkout}
	default:
		return false, tx.Commit()
	}
	var existing string
	err = tx.QueryRow(`SELECT id FROM credit_ledger WHERE reason=? AND ref_key=?`, reason, ref).Scan(&existing)
	if err == nil {
		return true, tx.Commit()
	}
	if !errors.Is(err, sql.ErrNoRows) {
		return false, err
	}
	var balance int64
	if _, err := tx.Exec(`UPDATE users SET credit_balance=credit_balance+? WHERE id=?`, delta, user); err != nil {
		return false, err
	}
	if err := tx.QueryRow(`SELECT credit_balance FROM users WHERE id=?`, user).Scan(&balance); err != nil {
		return false, err
	}
	metadata, err := json.Marshal(meta)
	if err != nil {
		return false, err
	}
	_, err = tx.Exec(`INSERT INTO credit_ledger(id,user_id,delta,balance_after,reason,ref_key,meta) VALUES(?,?,?,?,?,?,?)`, uuid.NewString(), user, delta, balance, reason, ref, string(metadata))
	if err != nil {
		return false, err
	}
	return false, tx.Commit()
}

func (h *Handlers) paymentModeMatches(mode string) bool {
	if h.CFG.CreemTestMode {
		return mode == "test" || mode == "sandbox"
	}
	return mode == "prod"
}
