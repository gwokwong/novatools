package api

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"novatools/server/internal/auth"
	"novatools/server/internal/credits"
)

// A debit and its recovery record are indivisible. Active runs are skipped by
// the single-instance worker; after a restart their in-memory ownership is gone.
func (h *Handlers) beginRun(user, tool string, cost int) (credits.Entry, error) {
	h.RunMu.Lock()
	defer h.RunMu.Unlock()
	tx, err := h.DB.Begin()
	if err != nil {
		return credits.Entry{}, err
	}
	defer tx.Rollback()
	key := uuid.NewString()
	spend, err := h.Credits.SpendInTx(tx, user, int64(cost), &tool, &key, nil)
	if err != nil {
		return credits.Entry{}, err
	}
	_, err = tx.Exec(`INSERT INTO tool_runs(id,user_id,tool,status,updated_at) VALUES(?,?,?,'running',?)`, spend.ID, user, tool, time.Now().UTC().Format(time.RFC3339Nano))
	if err != nil {
		return credits.Entry{}, err
	}
	if err = tx.Commit(); err != nil {
		return credits.Entry{}, err
	}
	h.ActiveRuns.Store(spend.ID, true)
	return spend, nil
}

func (h *Handlers) refundRun(id string) error {
	tx, err := h.DB.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	var user, status string
	var delta int64
	err = tx.QueryRow(`SELECT r.user_id,r.status,l.delta FROM tool_runs r JOIN credit_ledger l ON l.id=r.id AND l.user_id=r.user_id WHERE r.id=?`, id).Scan(&user, &status, &delta)
	if err != nil {
		return err
	}
	if status != "running" && status != "refund_pending" {
		return nil
	}
	if delta >= 0 {
		return errors.New("invalid recovery debit")
	}
	if _, _, err = h.Credits.GrantInTx(tx, user, -delta, credits.ReasonRefund, "refund:"+id, map[string]interface{}{"note": "Interrupted or failed tool run"}); err != nil {
		return err
	}
	if _, err = tx.Exec(`UPDATE tool_runs SET status='refunded',updated_at=? WHERE id=?`, time.Now().UTC().Format(time.RFC3339Nano), id); err != nil {
		return err
	}
	return tx.Commit()
}

func (h *Handlers) finishRun(id string, result gin.H) error {
	data, err := json.Marshal(result)
	if err != nil {
		return err
	}
	res, err := h.DB.Exec(`UPDATE tool_runs SET status='succeeded',result=?,updated_at=? WHERE id=? AND status='running'`, string(data), time.Now().UTC().Format(time.RFC3339Nano), id)
	if err != nil {
		return err
	}
	n, err := res.RowsAffected()
	if err == nil && n != 1 {
		return errors.New("tool run is no longer running")
	}
	return err
}

// RecoverRuns refunds abandoned synchronous debits, retries failed refunds,
// and resumes durable headshot jobs without requiring a browser poll.
func (h *Handlers) RecoverRuns() error {
	h.RunMu.Lock()
	rows, err := h.DB.Query(`SELECT id FROM tool_runs WHERE status IN ('running','refund_pending')`)
	if err != nil {
		h.RunMu.Unlock()
		return err
	}
	ids := []string{}
	for rows.Next() {
		var id string
		if err = rows.Scan(&id); err != nil {
			break
		}
		ids = append(ids, id)
	}
	if err == nil {
		err = rows.Err()
	}
	rows.Close()
	if err == nil {
		for _, id := range ids {
			if _, active := h.ActiveRuns.Load(id); active {
				continue
			}
			if e := h.refundRun(id); e != nil {
				log.Printf("recovery refund run=%s: %v", id, e)
				err = e
			}
		}
	}
	h.RunMu.Unlock()
	// Materialize rows before using the same single-connection database again.
	jobs, jobErr := h.DB.Query(`SELECT id,user_id,status FROM generation_jobs WHERE tool='headshot' AND status IN ('generating','refund_pending')`)
	if jobErr != nil {
		return jobErr
	}
	type pending struct{ id, user, status string }
	pendingJobs := []pending{}
	for jobs.Next() {
		var j pending
		if jobErr = jobs.Scan(&j.id, &j.user, &j.status); jobErr != nil {
			break
		}
		pendingJobs = append(pendingJobs, j)
	}
	if jobErr == nil {
		jobErr = jobs.Err()
	}
	jobs.Close()
	if jobErr != nil {
		return jobErr
	}
	for _, j := range pendingJobs {
		if j.status == "generating" {
			go h.generateHeadshots(j.user, j.id)
		} else {
			job, e := h.readJob(j.user, j.id)
			if e != nil {
				log.Printf("recovery job=%s: %v", j.id, e)
				continue
			}
			h.failHeadshot(job, errors.New("Retry pending refund"))
		}
	}
	return err
}

func (h *Handlers) StartRecovery(ctx context.Context) {
	go func() {
		ticker := time.NewTicker(30 * time.Second)
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				if err := h.RecoverRuns(); err != nil {
					log.Printf("tool recovery: %v", err)
				}
			}
		}
	}()
}

// Completed responses remain retrievable if the original HTTP response was lost.
func (h *Handlers) downloadRun(c *gin.Context) {
	var result sql.NullString
	var status string
	err := h.DB.QueryRow(`SELECT status,result FROM tool_runs WHERE id=? AND user_id=?`, c.Param("id"), auth.From(c).UserID).Scan(&status, &result)
	if errors.Is(err, sql.ErrNoRows) {
		fail(c, 404, "Result not found")
		return
	}
	if err != nil {
		fail(c, 500, "Could not read result")
		return
	}
	if !result.Valid || status != "succeeded" {
		fail(c, http.StatusConflict, "Result is not available")
		return
	}
	c.Header("Content-Disposition", `attachment; filename="yanceva-result.json"`)
	c.Data(200, "application/json; charset=utf-8", []byte(result.String))
}
