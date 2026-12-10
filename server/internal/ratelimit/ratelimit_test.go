package ratelimit

import (
	"fmt"
	"testing"
	"time"
)

func TestCleanupPreservesLongerWindows(t *testing.T) {
	l := New()
	if !l.Allow("login", 1, 15*time.Minute) {
		t.Fatal("first login was rejected")
	}
	// The login is two minutes old, but still counts in its 15-minute window.
	l.buckets["login"].hits[0] = time.Now().Add(-2 * time.Minute)
	for i := 0; i < 5001; i++ {
		l.Allow(fmt.Sprintf("checkout:%d", i), 1, time.Minute)
	}
	if l.Allow("login", 1, 15*time.Minute) {
		t.Fatal("short-window cleanup reset the active login limit")
	}
}

func TestCleanupRemovesExpiredBuckets(t *testing.T) {
	l := New()
	l.Allow("expired", 1, -time.Second)
	for i := 0; i < 5001; i++ {
		l.Allow(fmt.Sprintf("active:%d", i), 1, time.Minute)
	}
	if _, ok := l.buckets["expired"]; ok {
		t.Fatal("expired bucket was retained")
	}
}
