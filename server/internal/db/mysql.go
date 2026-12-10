package db

import (
	"context"
	"crypto/tls"
	"crypto/x509"
	"database/sql"
	"errors"
	"fmt"
	"net"
	"os"
	"time"

	"github.com/go-sql-driver/mysql"
	"novatools/server/internal/config"
)

// OpenConfigured keeps SQLite available locally; MySQL lives outside DATA_DIR.
func OpenConfigured(cfg *config.Config) (*sql.DB, error) {
	switch cfg.DBDriver {
	case "", "sqlite":
		return Open(cfg.DataDir)
	case "mysql":
		return openMySQL(cfg)
	default:
		return nil, errors.New("DB_DRIVER must be sqlite or mysql")
	}
}

func openMySQL(cfg *config.Config) (*sql.DB, error) {
	if cfg.MySQLHost == "" || cfg.MySQLDatabase == "" || cfg.MySQLUser == "" || cfg.MySQLPassword == "" {
		return nil, errors.New("set MYSQL_HOST, MYSQL_DATABASE, MYSQL_USER and MYSQL_PASSWORD")
	}
	if cfg.MySQLTLS != "true" && cfg.MySQLTLS != "false" {
		return nil, errors.New("MYSQL_TLS must be true or false")
	}
	tlsName := cfg.MySQLTLS
	if cfg.MySQLTLSCA != "" {
		if cfg.MySQLTLS != "true" {
			return nil, errors.New("MYSQL_TLS_CA requires MYSQL_TLS=true")
		}
		pem, err := os.ReadFile(cfg.MySQLTLSCA)
		if err != nil {
			return nil, fmt.Errorf("read MySQL CA: %w", err)
		}
		roots, err := x509.SystemCertPool()
		if err != nil {
			roots = x509.NewCertPool()
		}
		if !roots.AppendCertsFromPEM(pem) {
			return nil, errors.New("MYSQL_TLS_CA does not contain a valid CA certificate")
		}
		tlsName = "novatools"
		if err := mysql.RegisterTLSConfig(tlsName, &tls.Config{RootCAs: roots, ServerName: cfg.MySQLHost, MinVersion: tls.VersionTLS12}); err != nil {
			return nil, err
		}
	}
	port := cfg.MySQLPort
	if port == "" {
		port = "3306"
	}
	driverCfg := mysql.NewConfig()
	driverCfg.User, driverCfg.Passwd, driverCfg.DBName = cfg.MySQLUser, cfg.MySQLPassword, cfg.MySQLDatabase
	driverCfg.Net, driverCfg.Addr = "tcp", net.JoinHostPort(cfg.MySQLHost, port)
	driverCfg.TLSConfig = tlsName
	driverCfg.Collation = "utf8mb4_bin"
	driverCfg.Params = map[string]string{"charset": "utf8mb4"}
	driverCfg.Timeout = 10 * time.Second
	driverCfg.ReadTimeout, driverCfg.WriteTimeout = 30*time.Second, 30*time.Second
	database, err := sql.Open("mysql", driverCfg.FormatDSN())
	if err != nil {
		return nil, errors.New("could not initialize MySQL driver")
	}
	// The ledger's read/update transactions use the same single-writer model
	// as SQLite. Run one Go API instance even when using a remote database.
	database.SetMaxOpenConns(1)
	database.SetMaxIdleConns(1)
	database.SetConnMaxLifetime(3 * time.Minute)
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := database.PingContext(ctx); err != nil {
		database.Close()
		return nil, fmt.Errorf("connect to MySQL: %w", err)
	}
	for _, ddl := range mysqlSchema {
		if _, err := database.Exec(ddl); err != nil {
			database.Close()
			return nil, fmt.Errorf("initialize MySQL schema (requires MySQL 8.0.13+): %w", err)
		}
	}
	return database, nil
}

// ISO UTC strings keep the existing API, stored jobs and SQLite data format.
const mysqlTimestamp = `VARCHAR(35) NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(3), '%Y-%m-%dT%H:%i:%s.%fZ'))`

var mysqlSchema = []string{
	`CREATE TABLE IF NOT EXISTS tool_runs (
		id VARCHAR(64) PRIMARY KEY,
		user_id VARCHAR(64) NOT NULL,
		tool VARCHAR(64) NOT NULL,
		status VARCHAR(32) NOT NULL,
		result JSON,
		updated_at VARCHAR(35) NOT NULL,
		INDEX tool_runs_status_idx(status)
	) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin`,
	`CREATE TABLE IF NOT EXISTS email_verifications (
		user_id VARCHAR(64) PRIMARY KEY,
		token_hash VARCHAR(64) NOT NULL UNIQUE,
		expires_at BIGINT NOT NULL,
		sent_at BIGINT NOT NULL,
		verified_at BIGINT
	) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin`,
	`CREATE TABLE IF NOT EXISTS users (
		id VARCHAR(64) PRIMARY KEY,
		email VARCHAR(200) NOT NULL UNIQUE,
		password_hash VARCHAR(255) NOT NULL,
		credit_balance BIGINT NOT NULL DEFAULT 0,
		created_at ` + mysqlTimestamp + `
	) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin`,
	`CREATE TABLE IF NOT EXISTS session_revocations (
		token_hash VARCHAR(64) PRIMARY KEY,
		expires_at BIGINT NOT NULL
	) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin`,
	`CREATE TABLE IF NOT EXISTS credit_ledger (
		id VARCHAR(64) PRIMARY KEY,
		user_id VARCHAR(64) NOT NULL,
		delta BIGINT NOT NULL,
		balance_after BIGINT NOT NULL,
		reason VARCHAR(32) NOT NULL,
		ref_key VARCHAR(191),
		tool VARCHAR(64),
		meta JSON,
		created_at ` + mysqlTimestamp + `,
		INDEX credit_ledger_user_idx(user_id, created_at),
		UNIQUE KEY credit_ledger_idem_idx(reason, ref_key)
	) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin`,
	`CREATE TABLE IF NOT EXISTS generation_jobs (
		id VARCHAR(64) PRIMARY KEY,
		user_id VARCHAR(64) NOT NULL,
		tool VARCHAR(64) NOT NULL,
		status VARCHAR(32) NOT NULL,
		provider_job_id VARCHAR(255),
		params JSON,
		result_files JSON,
		error TEXT,
		credits_charged BIGINT NOT NULL DEFAULT 0,
		created_at ` + mysqlTimestamp + `,
		updated_at ` + mysqlTimestamp + `,
		INDEX generation_jobs_user_idx(user_id, created_at)
	) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin`,
	`CREATE TABLE IF NOT EXISTS files (
		id VARCHAR(64) PRIMARY KEY,
		user_id VARCHAR(64) NOT NULL,
		storage_path VARCHAR(1024) NOT NULL,
		mime_type VARCHAR(100) NOT NULL,
		size_bytes BIGINT NOT NULL,
		purpose VARCHAR(100) NOT NULL,
		created_at ` + mysqlTimestamp + `,
		INDEX files_user_idx(user_id)
	) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin`,
	`CREATE TABLE IF NOT EXISTS webhook_events (
		id VARCHAR(191) PRIMARY KEY,
		event_type VARCHAR(100) NOT NULL,
		payload JSON NOT NULL,
		processed_at ` + mysqlTimestamp + `
	) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin`,
}
