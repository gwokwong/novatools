// Package ratelimit is the in-memory sliding-window limiter, a port of
// src/lib/rate-limit.ts (single instance MVP; swap for Redis later).
package ratelimit

import (
	"sync"
	"time"
)

type bucket struct {
	hits      []time.Time
	expiresAt time.Time
}

type Limiter struct {
	mu      sync.Mutex
	buckets map[string]*bucket
}

func New() *Limiter {
	return &Limiter{buckets: map[string]*bucket{}}
}

// Allow records a hit and reports whether the caller is within the limit.
func (l *Limiter) Allow(key string, limit int, window time.Duration) bool {
	l.mu.Lock()
	defer l.mu.Unlock()

	now := time.Now()
	windowStart := now.Add(-window)
	b := l.buckets[key]
	if b == nil {
		b = &bucket{}
		l.buckets[key] = b
	}
	kept := b.hits[:0]
	for _, t := range b.hits {
		if t.After(windowStart) {
			kept = append(kept, t)
		}
	}
	if len(kept) >= limit {
		b.hits = kept
		return false
	}
	b.hits = append(kept, now)
	b.expiresAt = now.Add(window)
	if len(l.buckets) > 5000 {
		for k, v := range l.buckets {
			if !v.expiresAt.After(now) {
				delete(l.buckets, k)
			}
		}
	}
	return true
}
