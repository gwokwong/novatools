package api

import (
	"errors"
	"log"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"novatools/server/internal/auth"
	"novatools/server/internal/credits"
)

// A failed operation restores precisely its own debit, once.
func (h *Handlers) runTool(c *gin.Context, tool string, cost int, mock bool, run func() (gin.H, error)) {
	if mock && h.CFG.IsProd {
		fail(c, http.StatusServiceUnavailable, "This tool is not configured yet", "TOOL_NOT_CONFIGURED")
		return
	}
	user := auth.From(c).UserID
	var spend credits.Entry
	if mock {
		cost = 0
	} else {
		var err error
		spend, err = h.beginRun(user, tool, cost)
		if err != nil {
			var e credits.InsufficientError
			if errors.As(err, &e) {
				insufficient(c, e)
			} else {
				fail(c, 500, "Could not charge credits")
			}
			return
		}
		defer h.ActiveRuns.Delete(spend.ID)
	}
	c.Set("spendID", spend.ID)
	c.Set("creditsCharged", cost)
	result, err := run()
	if err != nil {
		refundPending := false
		if !mock {
			_, _ = h.DB.Exec(`UPDATE tool_runs SET status='refund_pending' WHERE id=? AND status='running'`, spend.ID)
			if refundErr := h.refundRun(spend.ID); refundErr != nil {
				log.Printf("refund spend=%s: %v", spend.ID, refundErr)
				refundPending = true
			}
		}
		log.Printf("tool=%s: %v", tool, err)
		message := "Demo failed. No credits were charged."
		if !mock {
			message = "Tool failed. Your credits have been refunded."
		}
		if refundPending {
			fail(c, http.StatusBadGateway, "Tool failed. Your credit refund is pending; contact support if it does not appear.", "REFUND_PENDING")
			return
		}
		fail(c, http.StatusBadGateway, message)
		return
	}
	balance, err := h.Credits.GetBalance(user)
	if err != nil {
		fail(c, 500, "Could not read credit balance")
		return
	}
	result["creditsSpent"], result["balance"], result["mock"] = cost, balance, mock
	if !mock && tool != "headshot" {
		result["runId"] = spend.ID
		if err := h.finishRun(spend.ID, result); err != nil {
			log.Printf("save result run=%s: %v", spend.ID, err)
			if refundErr := h.refundRun(spend.ID); refundErr != nil {
				fail(c, 502, "Could not save result. Your credit refund is pending.", "REFUND_PENDING")
			} else {
				fail(c, 502, "Could not save result. Credits were refunded.")
			}
			return
		}
	}
	c.JSON(http.StatusOK, result)
}

func bind(c *gin.Context, body any) bool {
	if err := c.ShouldBindJSON(body); err != nil {
		fail(c, 400, "Invalid input: "+err.Error())
		return false
	}
	return true
}

func nonblank(c *gin.Context, values ...string) bool {
	for _, value := range values {
		if strings.TrimSpace(value) == "" {
			fail(c, 400, "Required fields cannot be blank")
			return false
		}
	}
	return true
}

func (h *Handlers) getCredits(c *gin.Context) {
	user := auth.From(c).UserID
	balance, err := h.Credits.GetBalance(user)
	if err != nil {
		fail(c, 500, "Could not read credits")
		return
	}
	ledger, err := h.Credits.Ledger(user, 100)
	if err != nil {
		fail(c, 500, "Could not read ledger")
		return
	}
	usage := []gin.H{}
	rows, err := h.DB.Query(`SELECT tool, SUM(-delta), COUNT(*) FROM credit_ledger WHERE user_id=? AND reason='tool_usage' GROUP BY tool`, user)
	if err != nil {
		fail(c, 500, "Could not read usage")
		return
	}
	for rows.Next() {
		var tool *string
		var spent, calls int64
		if err := rows.Scan(&tool, &spent, &calls); err != nil {
			rows.Close()
			fail(c, 500, "Could not read usage")
			return
		}
		usage = append(usage, gin.H{"tool": tool, "spent": spent, "calls": calls})
	}
	err = rows.Err()
	rows.Close()
	if err != nil {
		fail(c, 500, "Could not read usage")
		return
	}
	verified, err := h.emailVerified(user)
	if err != nil {
		serverError(c, "credits verification", err)
		return
	}
	// Ledger IDs are debit IDs, so users can retrieve a completed response
	// even when the original HTTP response (and its runId) never arrived.
	completed := []string{}
	rows, err = h.DB.Query(`SELECT id FROM tool_runs WHERE user_id=? AND status='succeeded' ORDER BY updated_at DESC LIMIT 100`, user)
	if err != nil {
		serverError(c, "credits results", err)
		return
	}
	defer rows.Close()
	for rows.Next() {
		var id string
		if err := rows.Scan(&id); err != nil {
			serverError(c, "credits result", err)
			return
		}
		completed = append(completed, id)
	}
	if err := rows.Err(); err != nil {
		serverError(c, "credits results", err)
		return
	}
	c.JSON(200, gin.H{"balance": balance, "ledger": ledger, "usage": usage, "emailVerified": verified, "completedRunIds": completed})
}
