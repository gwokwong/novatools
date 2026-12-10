package credits

import (
	"errors"
	"sync"
	"testing"

	"novatools/server/internal/testdb"
)

func TestConcurrentSpendingAndIdempotentRefunds(t *testing.T) {
	database, _ := testdb.Open(t, t.TempDir())
	if _, err := database.Exec(`INSERT INTO users(id,email,password_hash) VALUES('test-user','test@example.com','unused')`); err != nil {
		t.Fatal(err)
	}
	s := NewStore(database)
	for i := 0; i < 2; i++ {
		if _, existed, err := s.Grant("test-user", 15, ReasonSignupBonus, "signup:test-user", nil); err != nil || existed != (i == 1) {
			t.Fatalf("signup grant existed=%v, error=%v", existed, err)
		}
	}
	var wg sync.WaitGroup
	entries := make(chan Entry, 20)
	for i := 0; i < 20; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			e, err := s.Spend("test-user", 1, "detect", nil)
			if err == nil {
				entries <- e
				return
			}
			var insufficient InsufficientError
			if !errors.As(err, &insufficient) {
				t.Errorf("unexpected spend error: %v", err)
			}
		}()
	}
	wg.Wait()
	close(entries)
	if len(entries) != 15 {
		t.Fatalf("%d spends succeeded, want 15", len(entries))
	}
	if balance, err := s.GetBalance("test-user"); err != nil || balance != 0 {
		t.Fatalf("balance=%d, want 0, error=%v", balance, err)
	}
	for entry := range entries {
		for i := 0; i < 2; i++ {
			if _, err := s.Refund("test-user", entry, "failed"); err != nil {
				t.Fatal(err)
			}
		}
	}
	if balance, err := s.GetBalance("test-user"); err != nil || balance != 15 {
		t.Fatalf("balance=%d after duplicate refunds, want 15, error=%v", balance, err)
	}
}
