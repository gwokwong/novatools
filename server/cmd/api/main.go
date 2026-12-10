package main

import (
	"context"
	"errors"
	"log"
	"net"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gin-gonic/gin"
	"novatools/server/internal/api"
	"novatools/server/internal/auth"
	"novatools/server/internal/config"
	"novatools/server/internal/credits"
	"novatools/server/internal/creem"
	"novatools/server/internal/db"
	"novatools/server/internal/mailer"
	"novatools/server/internal/ratelimit"
	"novatools/server/internal/storage"
)

func main() {
	cfg := config.Load()
	if cfg.IsProd {
		if mode := os.Getenv("CREEM_TEST_MODE"); mode != "" && mode != "true" && mode != "false" {
			log.Fatal("CREEM_TEST_MODE must be exactly true or false")
		}
		if len(cfg.AuthSecret) < 32 || cfg.AuthSecret == "dev-only-secret-change-me-in-production" {
			log.Fatal("Set AUTH_SECRET to a random secret of at least 32 characters")
		}
		gin.SetMode(gin.ReleaseMode)
	}
	auth.Init(cfg.AuthSecret)
	database, err := db.OpenConfigured(cfg)
	if err != nil {
		log.Fatal(err)
	}
	defer database.Close()
	h := &api.Handlers{DB: database, CFG: cfg, Credits: credits.NewStore(database), Creem: creem.New(cfg), Storage: storage.New(cfg.DataDir, database), Limiter: ratelimit.New()}
	h.SendVerification = mailer.VerificationSender(cfg)
	if h.SendVerification == nil {
		log.Print("Email verification is not configured; new registrations are disabled")
	}
	srv := &http.Server{Addr: net.JoinHostPort(cfg.Host, cfg.Port), Handler: api.NewRouter(h), ReadHeaderTimeout: 10 * time.Second, IdleTimeout: 60 * time.Second}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if err := h.RecoverRuns(); err != nil {
		log.Printf("startup recovery: %v", err)
	}
	h.StartRecovery(ctx)
	go func() {
		log.Printf("Yanceva Go API listening on %s", srv.Addr)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatal(err)
		}
	}()
	<-ctx.Done()
	shutdown, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	if err := srv.Shutdown(shutdown); err != nil {
		log.Print(err)
	}
}
