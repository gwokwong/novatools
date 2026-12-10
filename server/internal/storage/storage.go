// Package storage saves uploads/results on local disk and registers them in
// the files table (same layout as the TS stack: uploads/{u8}/{f8}/{id}.{ext}).
package storage

import (
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"errors"
	"os"
	"path/filepath"
	"strings"
)

type Store struct {
	DataDir string
	DB      *sql.DB
}

func New(dataDir string, db *sql.DB) *Store { return &Store{DataDir: dataDir, DB: db} }

func extFor(mime string) string {
	switch mime {
	case "image/png":
		return ".png"
	case "image/jpeg":
		return ".jpg"
	case "image/webp":
		return ".webp"
	case "application/zip":
		return ".zip"
	}
	return ".bin"
}

func randomID() string {
	b := make([]byte, 16)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}

// Save writes the buffer and inserts a files row; returns the file id.
func (s *Store) Save(userID string, data []byte, mimeType, purpose string) (string, error) {
	id := randomID()
	dir := filepath.Join(s.DataDir, "uploads", userID[:8], id[:8])
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return "", err
	}
	name := id + extFor(mimeType)
	abs := filepath.Join(dir, name)
	if err := os.WriteFile(abs, data, 0o644); err != nil {
		return "", err
	}
	rel, err := filepath.Rel(s.DataDir, abs)
	if err != nil {
		return "", err
	}
	_, err = s.DB.Exec(
		`INSERT INTO files (id, user_id, storage_path, mime_type, size_bytes, purpose)
		 VALUES (?, ?, ?, ?, ?, ?)`,
		id, userID, rel, mimeType, len(data), purpose,
	)
	if err != nil {
		return "", err
	}
	return id, nil
}

// Read resolves and loads a file, refusing paths outside the data dir.
func (s *Store) Read(userID, fileID string) ([]byte, string, error) {
	var path, mime string
	err := s.DB.QueryRow(
		`SELECT storage_path, mime_type FROM files WHERE id = ? AND user_id = ?`,
		fileID, userID,
	).Scan(&path, &mime)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, "", os.ErrNotExist
	}
	if err != nil {
		return nil, "", err
	}
	baseAbs, err := filepath.Abs(s.DataDir)
	if err != nil {
		return nil, "", err
	}
	abs, err := filepath.Abs(filepath.Join(s.DataDir, path))
	if err != nil {
		return nil, "", err
	}
	if abs == baseAbs || !strings.HasPrefix(abs, baseAbs+string(filepath.Separator)) {
		return nil, "", errors.New("invalid storage path")
	}
	data, err := os.ReadFile(abs)
	if err != nil {
		return nil, "", err
	}
	return data, mime, nil
}
