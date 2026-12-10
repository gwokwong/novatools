// Package credits is the append-only credit ledger, a faithful port of
// src/lib/credits.ts: idempotent grants via UNIQUE(reason, ref_key),
// atomic spends, refunds and revocations.
package credits

import (
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"

	"github.com/google/uuid"
)

const (
	ReasonSignupBonus = "signup_bonus"
	ReasonPurchase    = "purchase"
	ReasonToolUsage   = "tool_usage"
	ReasonRefund      = "refund"
	ReasonRevoke      = "revoke"
)

var ErrInsufficient = errors.New("insufficient credits")

type InsufficientError struct {
	Required  int64 `json:"required"`
	Available int64 `json:"available"`
}

func (e InsufficientError) Error() string {
	return fmt.Sprintf("Insufficient credits: need %d, have %d", e.Required, e.Available)
}

type Entry struct {
	ID           string                 `json:"id"`
	UserID       string                 `json:"-"`
	Delta        int64                  `json:"delta"`
	BalanceAfter int64                  `json:"balanceAfter"`
	Reason       string                 `json:"reason"`
	Tool         *string                `json:"tool"`
	Meta         map[string]interface{} `json:"meta"`
	CreatedAt    string                 `json:"createdAt"`
}

type Store struct{ DB *sql.DB }

func NewStore(db *sql.DB) *Store { return &Store{DB: db} }

func (s *Store) GetBalance(userID string) (int64, error) {
	var balance int64
	err := s.DB.QueryRow(
		`SELECT credit_balance FROM users WHERE id = ?`, userID,
	).Scan(&balance)
	if errors.Is(err, sql.ErrNoRows) {
		return 0, fmt.Errorf("user not found")
	}
	return balance, err
}

func (s *Store) spend(userID string, amount int64, tool, refKey *string, meta map[string]interface{}) (Entry, error) {
	if amount <= 0 {
		return Entry{}, errors.New("spend amount must be positive")
	}
	tx, err := s.DB.Begin()
	if err != nil {
		return Entry{}, err
	}
	defer tx.Rollback()
	entry, err := s.SpendInTx(tx, userID, amount, tool, refKey, meta)
	if err != nil {
		return Entry{}, err
	}
	return entry, tx.Commit()
}

// SpendInTx lets a durable tool run commit in the same transaction as its debit.
func (s *Store) SpendInTx(tx *sql.Tx, userID string, amount int64, tool, refKey *string, meta map[string]interface{}) (Entry, error) {
	if amount <= 0 {
		return Entry{}, errors.New("spend amount must be positive")
	}

	var balance int64
	err := tx.QueryRow(`SELECT credit_balance FROM users WHERE id = ?`, userID).Scan(&balance)
	if err != nil {
		return Entry{}, fmt.Errorf("user not found")
	}
	if balance < amount {
		return Entry{}, InsufficientError{Required: amount, Available: balance}
	}
	balanceAfter := balance - amount
	if _, err := tx.Exec(`UPDATE users SET credit_balance = ? WHERE id = ?`, balanceAfter, userID); err != nil {
		return Entry{}, err
	}
	entry, err := insertLedger(tx, userID, -amount, balanceAfter, ReasonToolUsage, refKey, tool, meta)
	if err != nil {
		return Entry{}, err
	}
	return entry, nil
}

// Spend deducts credits, generating a fresh idempotency key.
func (s *Store) Spend(userID string, amount int64, tool string, meta map[string]interface{}) (Entry, error) {
	key := uuid.NewString()
	return s.spend(userID, amount, &tool, &key, meta)
}

// grant inserts idempotently; returns the entry and whether it already existed.
func grant(tx *sql.Tx, userID string, amount int64, reason, refKey string, meta map[string]interface{}) (Entry, bool, error) {
	var id string
	err := tx.QueryRow(
		`SELECT id FROM credit_ledger WHERE reason = ? AND ref_key = ?`, reason, refKey,
	).Scan(&id)
	if err == nil {
		entry, getErr := getEntryByID(tx, id)
		return entry, true, getErr
	}
	if !errors.Is(err, sql.ErrNoRows) {
		return Entry{}, false, err
	}
	var balance int64
	if err := tx.QueryRow(`SELECT credit_balance FROM users WHERE id = ?`, userID).Scan(&balance); err != nil {
		return Entry{}, false, fmt.Errorf("user not found")
	}
	balanceAfter := balance + amount
	if _, err := tx.Exec(`UPDATE users SET credit_balance = ? WHERE id = ?`, balanceAfter, userID); err != nil {
		return Entry{}, false, err
	}
	entry, err := insertLedger(tx, userID, amount, balanceAfter, reason, &refKey, nil, meta)
	return entry, false, err
}

func (s *Store) Grant(userID string, amount int64, reason, refKey string, meta map[string]interface{}) (Entry, bool, error) {
	tx, err := s.DB.Begin()
	if err != nil {
		return Entry{}, false, err
	}
	defer tx.Rollback()
	entry, existed, err := s.GrantInTx(tx, userID, amount, reason, refKey, meta)
	if err != nil {
		return Entry{}, false, err
	}
	return entry, existed, tx.Commit()
}

// GrantInTx is Grant inside a caller-owned transaction, so a grant can commit
// atomically with other writes (for example the account it belongs to).
func (s *Store) GrantInTx(tx *sql.Tx, userID string, amount int64, reason, refKey string, meta map[string]interface{}) (Entry, bool, error) {
	return grant(tx, userID, amount, reason, refKey, meta)
}

// Refund restores the amount of a previous spend; idempotent per spend id.
func (s *Store) Refund(userID string, spendEntry Entry, note string) (Entry, error) {
	meta := map[string]interface{}{}
	if note != "" {
		meta["note"] = note
	}
	refKey := "refund:" + spendEntry.ID
	entry, _, err := s.Grant(userID, -spendEntry.Delta, ReasonRefund, refKey, meta)
	return entry, err
}

func (s *Store) Ledger(userID string, limit int) ([]Entry, error) {
	rows, err := s.DB.Query(
		`SELECT id, delta, balance_after, reason, tool, meta, created_at
		 FROM credit_ledger WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`,
		userID, limit,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanEntries(rows)
}

func insertLedger(tx *sql.Tx, userID string, delta, balanceAfter int64, reason string, refKey, tool *string, meta map[string]interface{}) (Entry, error) {
	var metaJSON *string
	if meta != nil {
		b, err := json.Marshal(meta)
		if err != nil {
			return Entry{}, err
		}
		s := string(b)
		metaJSON = &s
	}
	id := uuid.NewString()
	_, err := tx.Exec(
		`INSERT INTO credit_ledger (id, user_id, delta, balance_after, reason, ref_key, tool, meta)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
		id, userID, delta, balanceAfter, reason, refKey, tool, metaJSON,
	)
	if err != nil {
		return Entry{}, err
	}
	return Entry{
		ID: id, UserID: userID, Delta: delta, BalanceAfter: balanceAfter,
		Reason: reason, Tool: tool, Meta: meta, CreatedAt: "",
	}, nil
}

func getEntryByID(q interface{ QueryRow(string, ...any) *sql.Row }, id string) (Entry, error) {
	var e Entry
	var tool, meta sql.NullString
	err := q.QueryRow(
		`SELECT id, user_id, delta, balance_after, reason, tool, meta, created_at
		 FROM credit_ledger WHERE id = ?`, id,
	).Scan(&e.ID, &e.UserID, &e.Delta, &e.BalanceAfter, &e.Reason, &tool, &meta, &e.CreatedAt)
	if err != nil {
		return Entry{}, err
	}
	if tool.Valid {
		t := tool.String
		e.Tool = &t
	}
	if meta.Valid && meta.String != "" {
		_ = json.Unmarshal([]byte(meta.String), &e.Meta)
	}
	return e, nil
}

func scanEntries(rows *sql.Rows) ([]Entry, error) {
	out := []Entry{}
	for rows.Next() {
		var e Entry
		var tool, meta sql.NullString
		if err := rows.Scan(&e.ID, &e.Delta, &e.BalanceAfter, &e.Reason, &tool, &meta, &e.CreatedAt); err != nil {
			return nil, err
		}
		if tool.Valid {
			t := tool.String
			e.Tool = &t
		}
		if meta.Valid && meta.String != "" {
			_ = json.Unmarshal([]byte(meta.String), &e.Meta)
		}
		out = append(out, e)
	}
	return out, rows.Err()
}
