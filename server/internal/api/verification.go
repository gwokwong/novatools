package api

import (
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"errors"
	"log"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"novatools/server/internal/auth"
	"novatools/server/internal/credits"
)

func verificationToken() (string, string, error) {
	data := make([]byte, 32)
	if _, err := rand.Read(data); err != nil {
		return "", "", err
	}
	token := hex.EncodeToString(data)
	return token, verificationHash(token), nil
}

func verificationHash(token string) string {
	hash := sha256.Sum256([]byte(token))
	return hex.EncodeToString(hash[:])
}

func (h *Handlers) sendVerification(email, token string) bool {
	// A fragment keeps the secret out of HTTP request URLs and access logs.
	link := strings.TrimRight(h.CFG.SiteURL, "/") + "/verify-email#" + token
	if err := h.SendVerification(email, link); err != nil {
		log.Printf("verification delivery failed: %v", err)
		return false
	}
	return true
}

func (h *Handlers) emailVerified(user string) (bool, error) {
	var verified bool
	err := h.DB.QueryRow(`SELECT EXISTS(SELECT 1 FROM email_verifications WHERE user_id=? AND verified_at IS NOT NULL)`, user).Scan(&verified)
	return verified, err
}

func (h *Handlers) resendVerification(c *gin.Context) {
	s := auth.From(c)
	verified, err := h.emailVerified(s.UserID)
	if err != nil {
		serverError(c, "verification status", err)
		return
	}
	if verified {
		c.JSON(200, gin.H{"emailVerified": true})
		return
	}
	if h.SendVerification == nil {
		fail(c, 503, "Email verification is not configured", "EMAIL_NOT_CONFIGURED")
		return
	}
	token, hash, err := verificationToken()
	if err != nil {
		serverError(c, "verification token", err)
		return
	}
	tx, err := h.DB.Begin()
	if err != nil {
		serverError(c, "verification begin", err)
		return
	}
	defer tx.Rollback()
	var sent int64
	var verifiedAt sql.NullInt64
	err = tx.QueryRow(`SELECT sent_at,verified_at FROM email_verifications WHERE user_id=?`, s.UserID).Scan(&sent, &verifiedAt)
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		serverError(c, "verification lookup", err)
		return
	}
	if verifiedAt.Valid {
		c.JSON(200, gin.H{"emailVerified": true})
		return
	}
	now := time.Now().Unix()
	if err == nil && now-sent < 60 {
		fail(c, 429, "Wait one minute before requesting another verification email", "VERIFICATION_RATE_LIMIT")
		return
	}
	if errors.Is(err, sql.ErrNoRows) {
		_, err = tx.Exec(`INSERT INTO email_verifications(user_id,token_hash,expires_at,sent_at) VALUES(?,?,?,?)`, s.UserID, hash, now+86400, now)
	} else {
		_, err = tx.Exec(`UPDATE email_verifications SET token_hash=?,expires_at=?,sent_at=? WHERE user_id=?`, hash, now+86400, now, s.UserID)
	}
	if err != nil {
		serverError(c, "verification save", err)
		return
	}
	if err = tx.Commit(); err != nil {
		serverError(c, "verification commit", err)
		return
	}
	if !h.sendVerification(s.Email, token) {
		fail(c, 502, "Could not send verification email. Retry in one minute.", "EMAIL_DELIVERY_FAILED")
		return
	}
	c.JSON(200, gin.H{"emailSent": true, "emailVerified": false})
}

func (h *Handlers) verifyEmail(c *gin.Context) {
	var body struct {
		Token string `json:"token" binding:"required,len=64,hexadecimal"`
	}
	if c.ShouldBindJSON(&body) != nil {
		fail(c, 400, "Invalid or expired verification link", "VERIFICATION_INVALID")
		return
	}
	tx, err := h.DB.Begin()
	if err != nil {
		serverError(c, "verify begin", err)
		return
	}
	defer tx.Rollback()
	var user string
	var expires int64
	var verified sql.NullInt64
	err = tx.QueryRow(`SELECT v.user_id,v.expires_at,v.verified_at FROM email_verifications v JOIN users u ON u.id=v.user_id WHERE v.token_hash=?`, verificationHash(body.Token)).Scan(&user, &expires, &verified)
	if errors.Is(err, sql.ErrNoRows) || (err == nil && !verified.Valid && expires <= time.Now().Unix()) {
		fail(c, 400, "Invalid or expired verification link", "VERIFICATION_INVALID")
		return
	}
	if err != nil {
		serverError(c, "verify lookup", err)
		return
	}
	if !verified.Valid {
		if _, err = tx.Exec(`UPDATE email_verifications SET verified_at=? WHERE user_id=?`, time.Now().Unix(), user); err != nil {
			serverError(c, "verify update", err)
			return
		}
		if _, _, err = h.Credits.GrantInTx(tx, user, SignupBonusCredits, credits.ReasonSignupBonus, "signup:"+user, nil); err != nil {
			serverError(c, "verify bonus", err)
			return
		}
	}
	if err = tx.Commit(); err != nil {
		serverError(c, "verify commit", err)
		return
	}
	c.JSON(200, gin.H{"emailVerified": true})
}
