// Package testdb gives integration tests an isolated database on either backend.
package testdb

import (
	"database/sql"
	"net"
	"os"
	"strings"
	"testing"

	"github.com/go-sql-driver/mysql"
	"github.com/google/uuid"
	"novatools/server/internal/config"
	"novatools/server/internal/db"
)

// Open uses SQLite unless NOVATOOLS_TEST_MYSQL_DSN is explicitly set. MySQL
// tests create and drop only a randomly named database, never the DSN's DB.
func Open(t *testing.T, dir string) (*sql.DB, *config.Config) {
	t.Helper()
	cfg := &config.Config{DataDir: dir, DBDriver: "sqlite"}
	dsn := os.Getenv("NOVATOOLS_TEST_MYSQL_DSN")
	if dsn == "" {
		database, err := db.OpenConfigured(cfg)
		if err != nil {
			t.Fatal(err)
		}
		t.Cleanup(func() { database.Close() })
		return database, cfg
	}
	parsed, err := mysql.ParseDSN(dsn)
	if err != nil {
		t.Fatal("invalid NOVATOOLS_TEST_MYSQL_DSN")
	}
	parsed.DBName = ""
	admin, err := sql.Open("mysql", parsed.FormatDSN())
	if err != nil {
		t.Fatal("could not initialize MySQL test connection")
	}
	name := "novatools_test_" + strings.ReplaceAll(uuid.NewString(), "-", "")
	t.Cleanup(func() {
		if _, err := admin.Exec("DROP DATABASE IF EXISTS `" + name + "`"); err != nil {
			t.Error(err)
		}
		admin.Close()
	})
	if _, err := admin.Exec("CREATE DATABASE `" + name + "` CHARACTER SET utf8mb4 COLLATE utf8mb4_bin"); err != nil {
		t.Fatal(err)
	}
	host, port, err := net.SplitHostPort(parsed.Addr)
	if err != nil || parsed.Net != "tcp" {
		t.Fatal("MySQL test DSN must use tcp(host:port)")
	}
	cfg.DBDriver, cfg.MySQLHost, cfg.MySQLPort = "mysql", host, port
	cfg.MySQLDatabase, cfg.MySQLUser, cfg.MySQLPassword = name, parsed.User, parsed.Passwd
	cfg.MySQLTLS = "false"
	if parsed.TLSConfig == "true" {
		cfg.MySQLTLS = "true"
	} else if parsed.TLSConfig != "" && parsed.TLSConfig != "false" {
		t.Fatal("MySQL test TLS must be true or false")
	}
	database, err := db.OpenConfigured(cfg)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { database.Close() })
	return database, cfg
}
