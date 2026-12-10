package api

import (
	"encoding/json"
	"errors"
	"testing"
)

func TestHeadshotRefundAndFailureCommitTogether(t *testing.T) {
	a := newTestApp(t, 200)
	spend, err := a.h.Credits.Spend(a.user, CostHeadshot, "headshot", nil)
	if err != nil {
		t.Fatal(err)
	}
	params, _ := json.Marshal(headshotParams{SpendID: spend.ID})
	if _, err := a.h.DB.Exec(`INSERT INTO generation_jobs(id,user_id,tool,status,params,result_files,credits_charged)
		VALUES('refund-job',?,'headshot','generating',?,'[]',?)`, a.user, string(params), CostHeadshot); err != nil {
		t.Fatal(err)
	}
	trigger := `CREATE TRIGGER reject_failed_status BEFORE UPDATE ON generation_jobs
		WHEN NEW.status='failed' BEGIN SELECT RAISE(FAIL,'status storage unavailable'); END;`
	if a.h.CFG.DBDriver == "mysql" {
		trigger = `CREATE TRIGGER reject_failed_status BEFORE UPDATE ON generation_jobs FOR EACH ROW
			BEGIN IF NEW.status='failed' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='status storage unavailable'; END IF; END`
	}
	if _, err := a.h.DB.Exec(trigger); err != nil {
		t.Fatal(err)
	}
	job, err := a.h.readJob(a.user, "refund-job")
	if err != nil {
		t.Fatal(err)
	}
	a.h.failHeadshot(job, errors.New("provider failed"))
	a.requireBalance(t, 100)
	if _, err := a.h.DB.Exec(`DROP TRIGGER reject_failed_status`); err != nil {
		t.Fatal(err)
	}
	// A retry can now commit the failure and refund, exactly once.
	a.h.failHeadshot(job, errors.New("provider failed"))
	a.h.failHeadshot(job, errors.New("provider failed"))
	a.requireBalance(t, 200)
	job, err = a.h.readJob(a.user, "refund-job")
	if err != nil || job.Status != "failed" {
		t.Fatalf("job=%+v, error=%v", job, err)
	}
}
