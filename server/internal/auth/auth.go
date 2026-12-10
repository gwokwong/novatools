// Package auth implements password hashing and JWT sessions compatible with
// the Next.js stack: same AUTH_SECRET, same HS256 claims (sub, email), same
// cookie name — the Next.js middleware keeps verifying tokens produced here.
package auth

import (
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"errors"
	"log"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	jwt "github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
)

const SessionCookie = "nova_session"
const sessionDays = 30

type Session struct {
	UserID    string
	Email     string
	ExpiresAt int64
}

var secret []byte

func Init(secretStr string) {
	secret = []byte(secretStr)
}

func HashPassword(password string) (string, error) {
	bytes, err := bcrypt.GenerateFromPassword([]byte(password), 10)
	return string(bytes), err
}

// dummyHash is compared against when no account matches, so that "unknown
// email" costs the same bcrypt work as "wrong password" and response time
// does not reveal which emails are registered.
var dummyHash, _ = bcrypt.GenerateFromPassword([]byte(uuid.NewString()), 10)

// VerifyPassword reports whether password matches hash. An empty hash means
// the account does not exist; it still runs a comparison (and returns false).
func VerifyPassword(password, hash string) bool {
	if hash == "" {
		_ = bcrypt.CompareHashAndPassword(dummyHash, []byte(password))
		return false
	}
	return bcrypt.CompareHashAndPassword([]byte(hash), []byte(password)) == nil
}

// CreateToken mirrors createSessionToken in src/lib/session.ts.
func CreateToken(session Session) (string, error) {
	now := time.Now()
	claims := jwt.MapClaims{
		"email": session.Email,
		"sub":   session.UserID,
		"iat":   now.Unix(),
		"exp":   now.Add(sessionDays * 24 * time.Hour).Unix(),
		"jti":   uuid.NewString(),
	}
	return jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString(secret)
}

func VerifyToken(tokenStr string) (*Session, error) {
	token, err := jwt.Parse(tokenStr, func(t *jwt.Token) (any, error) {
		if t.Method != jwt.SigningMethodHS256 {
			return nil, errors.New("unexpected signing method")
		}
		return secret, nil
	}, jwt.WithExpirationRequired())
	if err != nil || !token.Valid {
		return nil, errors.New("invalid token")
	}
	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok {
		return nil, errors.New("invalid claims")
	}
	sub, _ := claims["sub"].(string)
	if sub == "" {
		return nil, errors.New("missing sub")
	}
	email, _ := claims["email"].(string)
	expires, _ := claims.GetExpirationTime()
	return &Session{UserID: sub, Email: email, ExpiresAt: expires.Unix()}, nil
}

func setCookie(c *gin.Context, token string) {
	http.SetCookie(c.Writer, &http.Cookie{
		Name:     SessionCookie,
		Value:    token,
		Path:     "/",
		MaxAge:   sessionDays * 24 * 60 * 60,
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
		Secure:   gin.Mode() == gin.ReleaseMode,
	})
}

func SetSessionCookie(c *gin.Context, session Session) error {
	token, err := CreateToken(session)
	if err != nil {
		return err
	}
	setCookie(c, token)
	return nil
}

func ClearSessionCookie(c *gin.Context) {
	http.SetCookie(c.Writer, &http.Cookie{
		Name:     SessionCookie,
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
		Secure:   gin.Mode() == gin.ReleaseMode,
	})
}

// Require is a gin middleware that resolves the session or returns 401.
func Require(database *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		token, err := c.Cookie(SessionCookie)
		if err == nil && token != "" {
			if session, err := VerifyToken(token); err == nil {
				// A valid signature alone is insufficient: the account must still
				// exist and this specific session must not have been logged out.
				err := database.QueryRow(`SELECT email FROM users WHERE id=? AND NOT EXISTS
					(SELECT 1 FROM session_revocations WHERE token_hash=? AND expires_at>?)`,
					session.UserID, tokenHash(token), time.Now().Unix()).Scan(&session.Email)
				if err != nil {
					if !errors.Is(err, sql.ErrNoRows) {
						log.Printf("session lookup: %v", err)
						c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Could not verify session"})
						return
					}
					rejectSession(c)
					return
				}
				c.Set("session", *session)
				c.Next()
				return
			}
		}
		rejectSession(c)
	}
}

func rejectSession(c *gin.Context) {
	ClearSessionCookie(c)
	c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Authentication required"})
}

func tokenHash(token string) string {
	sum := sha256.Sum256([]byte(token))
	return hex.EncodeToString(sum[:])
}

// RevokeSession persists logout across restarts without storing the raw cookie.
func RevokeSession(c *gin.Context, database *sql.DB) error {
	token, err := c.Cookie(SessionCookie)
	if err != nil {
		return err
	}
	tx, err := database.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if _, err := tx.Exec(`DELETE FROM session_revocations WHERE expires_at<=?`, time.Now().Unix()); err != nil {
		return err
	}
	if _, err := tx.Exec(`INSERT INTO session_revocations(token_hash,expires_at)
		SELECT ?,? WHERE NOT EXISTS (SELECT 1 FROM session_revocations WHERE token_hash=?)`, tokenHash(token), From(c).ExpiresAt, tokenHash(token)); err != nil {
		return err
	}
	return tx.Commit()
}

// From returns the session stored by Require.
func From(c *gin.Context) Session {
	v, ok := c.Get("session")
	if !ok {
		return Session{}
	}
	s, _ := v.(Session)
	return s
}
