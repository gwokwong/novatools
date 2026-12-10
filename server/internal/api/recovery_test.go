package api

import (
	"encoding/json"
	"errors"
	"testing"

	"github.com/gin-gonic/gin"
)

func TestInterruptedRunsRefundOnceAndActiveRunsArePreserved(t *testing.T) {
	a := newTestApp(t, 15)
	spend, err := a.h.beginRun(a.user, "detect", 1)
	if err != nil {
		t.Fatal(err)
	}
	if err = a.h.RecoverRuns(); err != nil {
		t.Fatal(err)
	}
	a.requireBalance(t, 14)
	a.h.ActiveRuns.Delete(spend.ID) // a fresh process has no live owner
	for i := 0; i < 2; i++ {
		if err = a.h.RecoverRuns(); err != nil {
			t.Fatal(err)
		}
	}
	a.requireBalance(t, 15)
}

func TestRunAndDebitCommitTogether(t *testing.T) {
	a := newTestApp(t, 15)
	trigger := `CREATE TRIGGER reject_run BEFORE INSERT ON tool_runs BEGIN SELECT RAISE(FAIL,'run unavailable'); END;`
	if a.h.CFG.DBDriver == "mysql" {
		trigger = `CREATE TRIGGER reject_run BEFORE INSERT ON tool_runs FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='run unavailable'`
	}
	if _, err := a.h.DB.Exec(trigger); err != nil {
		t.Fatal(err)
	}
	if _, err := a.h.beginRun(a.user, "detect", 1); err == nil {
		t.Fatal("expected durable run failure")
	}
	a.requireBalance(t, 15)
}

func TestCompletedResultSurvivesResponseLossAndIsPrivate(t *testing.T) {
	a := newTestApp(t, 15)
	spend, err := a.h.beginRun(a.user, "humanize", 2)
	if err != nil {
		t.Fatal(err)
	}
	if err = a.h.finishRun(spend.ID, gin.H{"rewritten": "Saved result"}); err != nil {
		t.Fatal(err)
	}
	a.h.ActiveRuns.Delete(spend.ID)
	if err = a.h.RecoverRuns(); err != nil {
		t.Fatal(err)
	}
	a.requireBalance(t, 13)
	r := a.request(t, "GET", "/api/tools/runs/"+spend.ID, nil, a.cookie)
	requireStatus(t, r, 200)
	var result map[string]string
	if err = json.Unmarshal(r.Body.Bytes(), &result); err != nil || result["rewritten"] != "Saved result" {
		t.Fatalf("result=%s error=%v", r.Body, err)
	}
	requireStatus(t, a.request(t, "GET", "/api/tools/runs/"+spend.ID, nil, a.secondUser(t)), 404)
	requireStatus(t, a.request(t, "GET", "/api/tools/runs/"+spend.ID, nil, nil), 401)
	account := a.request(t, "GET", "/api/credits", nil, a.cookie)
	requireStatus(t, account, 200)
	var overview struct {
		CompletedRunIDs []string `json:"completedRunIds"`
	}
	if err := json.Unmarshal(account.Body.Bytes(), &overview); err != nil || len(overview.CompletedRunIDs) != 1 || overview.CompletedRunIDs[0] != spend.ID {
		t.Fatalf("saved response is not discoverable from the dashboard: %s (%v)", account.Body, err)
	}
}

func TestRecoveryRetriesFailedRefundWithoutDoubleGrant(t *testing.T) {
	a := newTestApp(t, 15)
	spend, err := a.h.beginRun(a.user, "detect", 1)
	if err != nil {
		t.Fatal(err)
	}
	a.h.ActiveRuns.Delete(spend.ID)
	trigger := `CREATE TRIGGER reject_recovery_refund BEFORE INSERT ON credit_ledger WHEN NEW.reason='refund' BEGIN SELECT RAISE(FAIL,'refund unavailable'); END;`
	if a.h.CFG.DBDriver == "mysql" {
		trigger = `CREATE TRIGGER reject_recovery_refund BEFORE INSERT ON credit_ledger FOR EACH ROW BEGIN IF NEW.reason='refund' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='refund unavailable'; END IF; END`
	}
	if _, err = a.h.DB.Exec(trigger); err != nil {
		t.Fatal(err)
	}
	if err = a.h.RecoverRuns(); err == nil {
		t.Fatal("expected refund failure")
	}
	a.requireBalance(t, 14)
	if _, err = a.h.DB.Exec(`DROP TRIGGER reject_recovery_refund`); err != nil {
		t.Fatal(err)
	}
	for i := 0; i < 2; i++ {
		if err = a.h.RecoverRuns(); err != nil {
			t.Fatal(err)
		}
	}
	a.requireBalance(t, 15)
}

func TestHeadshotPendingRefundIsRecoveredWithoutGeneration(t *testing.T) {
	a := newTestApp(t, 200)
	spend, err := a.h.beginRun(a.user, "headshot", 100)
	if err != nil {
		t.Fatal(err)
	}
	params, _ := json.Marshal(headshotParams{SpendID: spend.ID})
	if _, err = a.h.DB.Exec(`INSERT INTO generation_jobs(id,user_id,tool,status,params,result_files,credits_charged) VALUES('pending-job',?,'headshot','refund_pending',?,'[]',100)`, a.user, string(params)); err != nil {
		t.Fatal(err)
	}
	if _, err = a.h.DB.Exec(`UPDATE tool_runs SET status='delegated' WHERE id=?`, spend.ID); err != nil {
		t.Fatal(err)
	}
	a.h.ActiveRuns.Delete(spend.ID)
	for i := 0; i < 2; i++ {
		if err = a.h.RecoverRuns(); err != nil {
			t.Fatal(err)
		}
	}
	a.requireBalance(t, 200)
	j, err := a.h.readJob(a.user, "pending-job")
	if err != nil || j.Status != "failed" {
		t.Fatal(j, err)
	}
	a.h.failHeadshot(j, errors.New("repeat"))
	a.requireBalance(t, 200)
}
