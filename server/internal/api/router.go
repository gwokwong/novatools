// Package api registers every route with response shapes identical to the
// Next.js implementation, so the frontend keeps working unchanged.
package api

import (
	"context"
	"database/sql"
	"errors"
	"log"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/go-sql-driver/mysql"

	"novatools/server/internal/ai"
	"novatools/server/internal/auth"
	"novatools/server/internal/config"
	"novatools/server/internal/credits"
	"novatools/server/internal/creem"
	"novatools/server/internal/ratelimit"
	"novatools/server/internal/storage"
)

const (
	SignupBonusCredits = 15
	CostRemoveBG       = 1
	CostCompliance     = 1
	ComplianceFixCost  = 1
	CostHeadshot       = 100
	CostDetectPerK     = 1
	CostHumanizePerK   = 2
	CostCopy           = 1
	CostResume         = 10
	CostPolicy         = 5
)

type Handlers struct {
	RunMu            sync.Mutex
	ActiveRuns       sync.Map
	SendVerification func(string, string) error
	JobLocks         sync.Map
	DB               *sql.DB
	CFG              *config.Config
	Credits          *credits.Store
	Creem            *creem.Client
	Storage          *storage.Store
	Limiter          *ratelimit.Limiter
}

// chargeableUnits mirrors chargeableUnits in src/lib/utils.ts.
func chargeableUnits(text string, perCharge int) int {
	if len(strings.TrimSpace(text)) == 0 {
		return 0
	}
	units := countWords(text)
	if units == 0 {
		return 0
	}
	k := (units + 999) / 1000 // ceil
	if k < 1 {
		k = 1
	}
	return k * perCharge
}

// countWords mirrors countWords in src/lib/utils.ts (CJK counts per char).
func countWords(text string) int {
	cjk := 0
	var sb strings.Builder
	for _, r := range text {
		if isCJK(r) {
			cjk++
			sb.WriteRune(' ')
		} else {
			sb.WriteRune(r)
		}
	}
	latin := 0
	for _, f := range strings.Fields(sb.String()) {
		_ = f
		latin++
	}
	return cjk + latin
}

func isCJK(r rune) bool {
	return (r >= 0x4E00 && r <= 0x9FFF) || (r >= 0x3040 && r <= 0x30FF) || (r >= 0xAC00 && r <= 0xD7AF)
}

func fail(c *gin.Context, status int, msg string, codes ...string) {
	body := gin.H{"error": msg}
	if len(codes) > 0 && codes[0] != "" {
		body["code"] = codes[0]
	}
	c.JSON(status, body)
}

func insufficient(c *gin.Context, e credits.InsufficientError) {
	c.JSON(http.StatusPaymentRequired, gin.H{
		"error":     "Not enough credits",
		"code":      "INSUFFICIENT_CREDITS",
		"required":  e.Required,
		"available": e.Available,
	})
}

func serverError(c *gin.Context, where string, err error) {
	log.Printf("%s: %v", where, err)
	fail(c, http.StatusInternalServerError, "Something went wrong. Please try again.")
}

// isUniqueViolation reports a duplicate key in either supported database.
func isUniqueViolation(err error) bool {
	var mysqlErr *mysql.MySQLError
	if errors.As(err, &mysqlErr) && mysqlErr.Number == 1062 {
		return true
	}
	return err != nil && strings.Contains(err.Error(), "UNIQUE constraint failed")
}

// rateLimit admits at most limit calls per window for each key. Limits are
// per caller: an authenticated route keys on the user, an anonymous one on
// the client IP as resolved through TRUSTED_PROXIES (never a shared bucket).
func rateLimit(h *Handlers, bucket string, limit int, window time.Duration, key func(*gin.Context) string) gin.HandlerFunc {
	return func(c *gin.Context) {
		if !h.Limiter.Allow(bucket+":"+key(c), limit, window) {
			code := ""
			if bucket == "verify-email" || bucket == "resend-verification" {
				code = "VERIFICATION_RATE_LIMIT"
			}
			fail(c, http.StatusTooManyRequests, "Too many requests, retry later", code)
			c.Abort()
			return
		}
		c.Next()
	}
}

func rateLimitIP(h *Handlers, bucket string, limit int, window time.Duration) gin.HandlerFunc {
	return rateLimit(h, bucket, limit, window, func(c *gin.Context) string { return "ip:" + c.ClientIP() })
}

// rateLimitUser must sit behind auth.Require, which resolves the session.
func rateLimitUser(h *Handlers, bucket string, limit int, window time.Duration) gin.HandlerFunc {
	return rateLimit(h, bucket, limit, window, func(c *gin.Context) string { return "user:" + auth.From(c).UserID })
}

func NewRouter(h *Handlers) *gin.Engine {
	r := gin.New()
	r.Use(gin.Logger(), gin.Recovery())
	r.Use(sameOriginWrites(h.CFG.SiteURL))
	r.MaxMultipartMemory = 8 << 20
	proxies := h.CFG.TrustedProxies
	if len(proxies) == 0 {
		proxies = []string{"127.0.0.1", "::1"}
	}
	if err := r.SetTrustedProxies(proxies); err != nil {
		log.Printf("TRUSTED_PROXIES is invalid; ignoring X-Forwarded-For: %v", err)
		_ = r.SetTrustedProxies(nil)
	}
	// Next.js forwards the client address in X-Forwarded-For only. Gin's other
	// default, X-Real-IP, is passed through from the request and can be forged.
	r.RemoteIPHeaders = []string{"X-Forwarded-For"}
	r.Use(func(c *gin.Context) {
		c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, 170<<20)
		c.Header("X-Content-Type-Options", "nosniff")
		// Every response is specific to the caller's session or input.
		c.Header("Cache-Control", "no-store")
		c.Next()
	})

	// health
	r.GET("/api/health", func(c *gin.Context) {
		ctx, cancel := context.WithTimeout(c.Request.Context(), 2*time.Second)
		defer cancel()
		if err := h.DB.PingContext(ctx); err != nil {
			c.JSON(http.StatusServiceUnavailable, gin.H{"ok": false, "error": "Database unavailable"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"ok": true, "mockText": !ai.IsTextConfigured(h.CFG), "mockImage": !ai.IsImageConfigured(h.CFG)})
	})

	// auth
	r.POST("/api/auth/signup", rateLimitIP(h, "signup", 10, time.Hour), h.signup)
	r.POST("/api/auth/login", rateLimitIP(h, "login", 20, 15*time.Minute), h.login)
	r.POST("/api/auth/verify-email", rateLimitIP(h, "verify-email", 30, time.Hour), h.verifyEmail)
	authed := r.Group("", auth.Require(h.DB))
	{
		authed.POST("/api/auth/logout", h.logout)
		authed.GET("/api/auth/me", h.me)
		authed.POST("/api/auth/resend-verification", rateLimitUser(h, "resend-verification", 5, time.Hour), h.resendVerification)
		authed.GET("/api/credits", h.getCredits)
		authed.GET("/api/tools/runs/:id", h.downloadRun)
		authed.POST("/api/billing/checkout", rateLimitUser(h, "checkout", 10, time.Minute), h.checkout)
		authed.GET("/api/files/:id", h.serveFile)
		authed.POST("/api/tools/remove-bg", h.removeBG)
		authed.POST("/api/tools/compliance", h.complianceAnalyze)
		authed.PUT("/api/tools/compliance", h.complianceFix)
		authed.POST("/api/tools/headshot", rateLimitUser(h, "headshot", 10, time.Minute), h.headshotCreate)
		authed.GET("/api/tools/headshot", h.headshotList)
		authed.GET("/api/tools/headshot/:id", h.headshotStatus)
		authed.POST("/api/tools/detect", h.detect)
		authed.POST("/api/tools/humanize", h.humanize)
		authed.POST("/api/tools/copy", h.copy)
		authed.POST("/api/tools/resume", h.resume)
		authed.POST("/api/tools/policy", h.policy)
	}
	// public pack catalog (GET passes the Next middleware too)
	r.GET("/api/billing/checkout", h.packCatalog)
	// webhook (signature-verified)
	r.POST("/api/webhooks/creem", h.creemWebhook)

	return r
}
