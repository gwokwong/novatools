package api

import (
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"novatools/server/internal/ai"
	"novatools/server/internal/auth"
	"novatools/server/internal/credits"
)

type headshotParams struct {
	Style      string   `json:"style"`
	References []string `json:"references"`
	SpendID    string   `json:"spendId"`
	Mock       bool     `json:"mock"`
}
type headshotJob struct {
	ID      string         `json:"id"`
	Status  string         `json:"status"`
	Images  []string       `json:"images"`
	Error   *string        `json:"error"`
	Created string         `json:"createdAt"`
	Updated string         `json:"updatedAt"`
	User    string         `json:"-"`
	Params  headshotParams `json:"-"`
}

func (h *Handlers) readJob(user, id string) (headshotJob, error) {
	j := headshotJob{Images: []string{}}
	var params, files sql.NullString
	err := h.DB.QueryRow(`SELECT id,user_id,status,params,result_files,error,created_at,updated_at FROM generation_jobs WHERE id=? AND user_id=? AND tool='headshot'`, id, user).Scan(&j.ID, &j.User, &j.Status, &params, &files, &j.Error, &j.Created, &j.Updated)
	if err != nil {
		return j, err
	}
	if err := json.Unmarshal([]byte(params.String), &j.Params); err != nil {
		return j, err
	}
	if files.Valid {
		if err := json.Unmarshal([]byte(files.String), &j.Images); err != nil {
			return j, err
		}
	}
	return j, nil
}
func (h *Handlers) headshotCreate(c *gin.Context) {
	var b struct {
		Images []struct {
			Base64 string `json:"base64" binding:"required,min=50,max=15728640"`
			Mime   string `json:"mimeType" binding:"required,oneof=image/png image/jpeg image/webp"`
		} `json:"images" binding:"required,min=1,max=12,dive"`
		Style string `json:"style" binding:"required,oneof=corporate creative outdoor"`
	}
	if !bind(c, &b) {
		return
	}
	// Validate every source before charging. Processing, saving, and provider
	// failures below are all covered by the shared refund boundary.
	for _, img := range b.Images {
		if _, err := imageBytes(img.Base64); err != nil {
			fail(c, 400, err.Error())
			return
		}
	}
	user := auth.From(c).UserID
	mock := !ai.IsImageConfigured(h.CFG)
	h.runTool(c, "headshot", CostHeadshot, mock, func() (gin.H, error) {
		refs := []string{}
		for _, img := range b.Images {
			data, err := imageBytes(img.Base64)
			if err != nil {
				return nil, err
			}
			prepared, err := ai.PrepareImage(data, 1024)
			if err != nil {
				return nil, err
			}
			id, err := h.Storage.Save(user, prepared, "image/jpeg", "headshot_input")
			if err != nil {
				return nil, err
			}
			refs = append(refs, id)
		}
		// The debit is the latest headshot spend in this request; use the explicit
		// request-scoped ID set by runTool rather than querying the latest ledger.
		spendID := c.GetString("spendID")
		params, _ := json.Marshal(headshotParams{b.Style, refs, spendID, mock})
		id := uuid.NewString()
		tx, err := h.DB.Begin()
		if err != nil {
			return nil, err
		}
		defer tx.Rollback()
		_, err = tx.Exec(`INSERT INTO generation_jobs(id,user_id,tool,status,params,result_files,credits_charged) VALUES(?,?,'headshot','generating',?,'[]',?)`, id, user, string(params), c.GetInt("creditsCharged"))
		if err != nil {
			return nil, err
		}
		if spendID != "" {
			if _, err = tx.Exec(`UPDATE tool_runs SET status='delegated' WHERE id=? AND status='running'`, spendID); err != nil {
				return nil, err
			}
		}
		if err = tx.Commit(); err != nil {
			return nil, err
		}
		go h.generateHeadshots(user, id)
		return gin.H{"jobId": id, "status": "generating"}, nil
	})
}
func (h *Handlers) headshotStatus(c *gin.Context) {
	user, id := auth.From(c).UserID, c.Param("id")
	j, err := h.readJob(user, id)
	if errors.Is(err, sql.ErrNoRows) {
		fail(c, 404, "Job not found")
		return
	}
	if err != nil {
		fail(c, 500, "Could not read job")
		return
	}
	if j.Status == "generating" {
		go h.generateHeadshots(user, id)
	}
	c.JSON(200, gin.H{"job": j, "progress": gin.H{"generated": len(j.Images), "total": 8}, "mock": j.Params.Mock})
}
func (h *Handlers) headshotList(c *gin.Context) {
	rows, err := h.DB.Query(`SELECT id FROM generation_jobs WHERE user_id=? AND tool='headshot' ORDER BY created_at DESC LIMIT 50`, auth.From(c).UserID)
	if err != nil {
		fail(c, 500, "Could not read jobs")
		return
	}
	ids := []string{}
	for rows.Next() {
		var id string
		if err := rows.Scan(&id); err != nil {
			rows.Close()
			fail(c, 500, "Could not read jobs")
			return
		}
		ids = append(ids, id)
	}
	rows.Close()
	jobs := []headshotJob{}
	for _, id := range ids {
		j, err := h.readJob(auth.From(c).UserID, id)
		if err != nil {
			fail(c, 500, "Could not read jobs")
			return
		}
		jobs = append(jobs, j)
	}
	c.JSON(200, gin.H{"jobs": jobs})
}

var variations = []string{"front-facing, confident smile", "slightly angled, subtle smile", "confident expression", "relaxed friendly look", "three-quarter view, approachable", "neutral professional expression", "warm smile, slight head tilt", "classic executive pose"}

func (h *Handlers) generateHeadshots(user, id string) {
	value, _ := h.JobLocks.LoadOrStore(id, &sync.Mutex{})
	lock := value.(*sync.Mutex)
	if !lock.TryLock() {
		return
	}
	defer lock.Unlock()
	// Runs after the terminal state is durable (below), so a poll that
	// recreates the lock reads a finished job and exits instead of regenerating.
	defer h.JobLocks.Delete(id)
	j, err := h.readJob(user, id)
	if err != nil || j.Status != "generating" {
		return
	}
	if !j.Params.Mock && !ai.IsImageConfigured(h.CFG) {
		h.failHeadshot(j, errors.New("Image provider is not configured for this paid job"))
		return
	}
	style, ok := ai.FindHeadshotStyle(j.Params.Style)
	if !ok || len(j.Params.References) == 0 {
		h.failHeadshot(j, errors.New("Job references missing; please create a new headshot job"))
		return
	}
	// Persist each image so a process restart can resume the remaining set.
	for len(j.Images) < 8 {
		index := len(j.Images)
		ref, _, err := h.Storage.Read(user, j.Params.References[index%len(j.Params.References)])
		if err != nil {
			h.failHeadshot(j, err)
			return
		}
		cfg := *h.CFG
		if j.Params.Mock {
			cfg.ReplicateToken = ""
		}
		data, err := ai.GenerateHeadshot(&cfg, ref, style, variations[index])
		if err != nil {
			h.failHeadshot(j, err)
			return
		}
		file, err := h.Storage.Save(user, data, "image/png", "result:headshot")
		if err != nil {
			h.failHeadshot(j, err)
			return
		}
		j.Images = append(j.Images, "/api/files/"+file)
		files, _ := json.Marshal(j.Images)
		status := "generating"
		if len(j.Images) == 8 {
			status = "succeeded"
		}
		if _, err := h.DB.Exec(`UPDATE generation_jobs SET result_files=?,status=?,updated_at=? WHERE id=?`, string(files), status, time.Now().UTC().Format(time.RFC3339Nano), id); err != nil {
			h.failHeadshot(j, err)
			return
		}
	}
}
func (h *Handlers) failHeadshot(j headshotJob, err error) {
	log.Printf("headshot=%s: %v", j.ID, err)
	// Persist the failure intent before refunding; a retry must not regenerate
	// a job whose refund transaction temporarily failed.
	if _, e := h.DB.Exec(`UPDATE generation_jobs SET status='refund_pending' WHERE id=? AND status='generating'`, j.ID); e != nil {
		log.Printf("headshot failure intent=%s: %v", j.ID, e)
		return
	}
	tx, err := h.DB.Begin()
	if err != nil {
		log.Printf("headshot failure=%s: %v", j.ID, err)
		return
	}
	defer tx.Rollback()
	var current string
	if err := tx.QueryRow(`SELECT status FROM generation_jobs WHERE id=?`, j.ID).Scan(&current); err != nil || current != "refund_pending" {
		return
	}
	message := "Demo generation failed; no credits were charged"
	if !j.Params.Mock || j.Params.SpendID != "" {
		key := "refund:" + j.Params.SpendID
		if j.Params.SpendID == "" {
			key = "refund:job:" + j.ID
		}
		if _, _, refundErr := h.Credits.GrantInTx(tx, j.User, CostHeadshot, credits.ReasonRefund, key, map[string]interface{}{"jobId": j.ID, "note": "Headshot generation failed"}); refundErr != nil {
			log.Printf("headshot refund=%s: %v", j.ID, refundErr)
			return
		}
		message = fmt.Sprintf("Generation failed; %d credits refunded", CostHeadshot)
	}
	// A refundable job must become terminal in the same transaction, so a
	// failed status write cannot leave a refunded job eligible to resume.
	_, updateErr := tx.Exec(`UPDATE generation_jobs SET status='failed',error=?,updated_at=? WHERE id=?`, message, time.Now().UTC().Format(time.RFC3339Nano), j.ID)
	if updateErr != nil {
		log.Printf("headshot status=%s: %v", j.ID, updateErr)
		return
	}
	if j.Params.SpendID != "" {
		if _, err := tx.Exec(`UPDATE tool_runs SET status='refunded' WHERE id=?`, j.Params.SpendID); err != nil {
			return
		}
	}
	if err := tx.Commit(); err != nil {
		log.Printf("headshot failure=%s: %v", j.ID, err)
	}
}
