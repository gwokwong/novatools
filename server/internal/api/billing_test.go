package api

import (
	"testing"

	"github.com/gin-gonic/gin"
)

// A zero-dollar completed order is valid (e.g. a 100% review coupon).
// Entitlement is determined by the configured product, not a query parameter
// or an incoming metadata.credits value.
func paidEvent(user, packID, productID string) gin.H {
	return gin.H{"id": "event-purchase", "eventType": "checkout.completed", "object": gin.H{
		"id": "checkout-1", "status": "completed", "mode": "test", "units": 1,
		"order":    gin.H{"id": "order-1", "status": "paid", "currency": "USD", "product": productID, "amount_paid": 0},
		"metadata": gin.H{"userId": user, "packId": packID, "credits": 999999},
	}}
}

func TestSignedPurchasesMustMatchProductStatusAndEnvironment(t *testing.T) {
	for _, mutation := range []struct {
		name   string
		change func(gin.H)
	}{
		{"pending checkout", func(o gin.H) { o["status"] = "pending" }},
		{"unpaid order", func(o gin.H) { o["order"].(gin.H)["status"] = "pending" }},
		{"wrong product", func(o gin.H) { o["order"].(gin.H)["product"] = "cheaper-product" }},
		{"wrong currency", func(o gin.H) { o["order"].(gin.H)["currency"] = "EUR" }},
		{"wrong environment", func(o gin.H) { o["mode"] = "prod" }},
		{"multiple units", func(o gin.H) { o["units"] = 2 }},
	} {
		t.Run(mutation.name, func(t *testing.T) {
			a := newTestApp(t, 15)
			a.h.CFG.CreemTestMode, a.h.CFG.CreemProdPro = true, "product-pro"
			event := paidEvent(a.user, "pro", "product-pro")
			mutation.change(event["object"].(gin.H))
			requireStatus(t, a.webhook(t, event, true), 500)
			a.requireBalance(t, 15)
			// A rejected event was not acknowledged or deduplicated: a corrected
			// delivery with the same ID can still credit the intended purchase.
			requireStatus(t, a.webhook(t, paidEvent(a.user, "pro", "product-pro"), true), 200)
			a.requireBalance(t, 415)
		})
	}
}

func TestUnsuccessfulRefundDoesNotRevokeCredits(t *testing.T) {
	a := newTestApp(t, 15)
	a.h.CFG.CreemTestMode, a.h.CFG.CreemProdPro = true, "product-pro"
	requireStatus(t, a.webhook(t, paidEvent(a.user, "pro", "product-pro"), true), 200)
	refund := gin.H{"id": "event-refund", "eventType": "refund.created", "object": gin.H{
		"id": "refund-1", "status": "pending", "mode": "test", "refund_amount": 1490,
		"transaction": gin.H{"order": "order-1", "amount_paid": 1490},
	}}
	requireStatus(t, a.webhook(t, refund, true), 500)
	a.requireBalance(t, 415)
	refund["object"].(gin.H)["status"] = "succeeded"
	requireStatus(t, a.webhook(t, refund, true), 200)
	a.requireBalance(t, 15)
}
