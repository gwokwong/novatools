package api

import (
	"database/sql"
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"

	"novatools/server/internal/auth"
)

type signupReq struct {
	Email    string `json:"email" binding:"required,email,max=200"`
	Password string `json:"password" binding:"required,min=8"`
}

type loginReq struct {
	Email    string `json:"email" binding:"required,email,max=200"`
	Password string `json:"password" binding:"required"`
}

// credentialRules replaces validator output, which names struct fields and
// tags rather than telling the caller what to fix. bcrypt caps passwords at
// 72 bytes, which the character-based `max` tag does not express.
const credentialRules = "Enter a valid email address and a password of 8 to 72 bytes"

func (h *Handlers) signup(c *gin.Context) {
	var body signupReq
	if err := c.ShouldBindJSON(&body); err != nil {
		fail(c, http.StatusBadRequest, credentialRules)
		return
	}
	if h.SendVerification == nil {
		fail(c, http.StatusServiceUnavailable, "Registration is unavailable until email verification is configured", "EMAIL_NOT_CONFIGURED")
		return
	}
	email := strings.ToLower(strings.TrimSpace(body.Email))
	hash, err := auth.HashPassword(body.Password)
	if err != nil {
		fail(c, http.StatusBadRequest, credentialRules)
		return
	}

	token, tokenHash, err := verificationToken()
	if err != nil {
		serverError(c, "signup verification token", err)
		return
	}
	// New accounts start without credits. Only a verified email can claim the
	// one-time signup bonus; the unique email index serializes duplicate signups.
	id := uuid.NewString()
	tx, err := h.DB.Begin()
	if err != nil {
		serverError(c, "signup begin", err)
		return
	}
	defer tx.Rollback()
	if _, err := tx.Exec(
		`INSERT INTO users (id, email, password_hash, credit_balance) VALUES (?, ?, ?, 0)`,
		id, email, hash,
	); err != nil {
		if isUniqueViolation(err) {
			fail(c, http.StatusConflict, "An account with this email already exists")
			return
		}
		serverError(c, "signup insert", err)
		return
	}
	now := time.Now().Unix()
	if _, err := tx.Exec(`INSERT INTO email_verifications(user_id,token_hash,expires_at,sent_at) VALUES(?,?,?,?)`, id, tokenHash, now+86400, now); err != nil {
		serverError(c, "signup verification", err)
		return
	}
	if err := tx.Commit(); err != nil {
		serverError(c, "signup commit", err)
		return
	}

	if err := auth.SetSessionCookie(c, auth.Session{UserID: id, Email: email}); err != nil {
		serverError(c, "signup session", err)
		return
	}
	sent := h.sendVerification(email, token)
	c.JSON(http.StatusOK, gin.H{"emailSent": sent, "user": gin.H{"id": id, "email": email, "credits": 0, "emailVerified": false}})
}

func (h *Handlers) login(c *gin.Context) {
	var body loginReq
	if err := c.ShouldBindJSON(&body); err != nil {
		fail(c, http.StatusBadRequest, "Enter your email address and password")
		return
	}
	email := strings.ToLower(strings.TrimSpace(body.Email))
	// Per-account budget alongside the per-IP one, so a distributed guessing
	// attempt is still bounded even when every guess arrives from a new address.
	if !h.Limiter.Allow("login-account:"+email, 20, 15*time.Minute) {
		fail(c, http.StatusTooManyRequests, "Too many sign-in attempts for this account, retry later")
		return
	}

	var id, hash string
	err := h.DB.QueryRow(`SELECT id, password_hash FROM users WHERE email = ?`, email).Scan(&id, &hash)
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		serverError(c, "login lookup", err)
		return
	}
	validPassword := auth.VerifyPassword(body.Password, hash)
	if err != nil || !validPassword {
		fail(c, http.StatusUnauthorized, "Invalid email or password")
		return
	}
	if err := auth.SetSessionCookie(c, auth.Session{UserID: id, Email: email}); err != nil {
		serverError(c, "login session", err)
		return
	}
	balance, err := h.Credits.GetBalance(id)
	if err != nil {
		serverError(c, "login balance", err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"user": gin.H{"id": id, "email": email, "credits": balance}})
}

func (h *Handlers) logout(c *gin.Context) {
	if err := auth.RevokeSession(c, h.DB); err != nil {
		serverError(c, "logout revoke", err)
		return
	}
	auth.ClearSessionCookie(c)
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

func (h *Handlers) me(c *gin.Context) {
	s := auth.From(c)
	balance, err := h.Credits.GetBalance(s.UserID)
	if err != nil {
		serverError(c, "me balance", err)
		return
	}
	verified, err := h.emailVerified(s.UserID)
	if err != nil {
		serverError(c, "me verification", err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"user": gin.H{"id": s.UserID, "email": s.Email, "credits": balance, "emailVerified": verified}})
}
