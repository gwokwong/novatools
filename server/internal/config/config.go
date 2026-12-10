// Package config loads server configuration from environment variables.
// The names and semantics mirror the Next.js implementation so both stacks
// can run against the same .env.
package config

import (
	"os"
	"strings"
)

// defaultTrustedProxies covers a same-host setup: browsers reach Next.js,
// which forwards /api/* to Go from loopback and sets X-Forwarded-For.
const defaultTrustedProxies = "127.0.0.1,::1"

type Config struct {
	// Core
	DataDir       string
	SiteURL       string
	DBDriver      string
	MySQLHost     string
	MySQLPort     string
	MySQLDatabase string
	MySQLUser     string
	MySQLPassword string
	MySQLTLS      string
	MySQLTLSCA    string

	// Networking
	Host           string   // listener address; loopback unless Next.js runs on another host
	Port           string   //
	TrustedProxies []string // peers whose X-Forwarded-For identifies the client

	// Auth
	AuthSecret   string
	IsProd       bool
	ResendAPIKey string
	EmailFrom    string

	// Creem
	CreemTestMode     bool
	CreemAPIKey       string
	CreemWebhookSecrt string
	CreemProdStarter  string
	CreemProdPro      string
	CreemProdBusiness string

	// Text AI (OpenAI-compatible)
	OpenAIKey     string
	OpenAIBaseURL string
	TextModel     string
	VisionModel   string

	// Image AI
	ReplicateToken string
}

func Load() *Config {
	return &Config{
		DataDir:           getenv("DATA_DIR", "data"),
		DBDriver:          getenv("DB_DRIVER", "sqlite"),
		MySQLHost:         os.Getenv("MYSQL_HOST"),
		MySQLPort:         getenv("MYSQL_PORT", "3306"),
		MySQLDatabase:     os.Getenv("MYSQL_DATABASE"),
		MySQLUser:         os.Getenv("MYSQL_USER"),
		MySQLPassword:     os.Getenv("MYSQL_PASSWORD"),
		MySQLTLS:          getenv("MYSQL_TLS", "true"),
		MySQLTLSCA:        os.Getenv("MYSQL_TLS_CA"),
		Host:              getenv("GO_HOST", "127.0.0.1"),
		Port:              getenv("GO_PORT", "8080"),
		TrustedProxies:    splitList(getenv("TRUSTED_PROXIES", defaultTrustedProxies)),
		SiteURL:           getenv("NEXT_PUBLIC_SITE_URL", "http://localhost:3000"),
		AuthSecret:        getenv("AUTH_SECRET", "dev-only-secret-change-me-in-production"),
		ResendAPIKey:      os.Getenv("RESEND_API_KEY"),
		EmailFrom:         os.Getenv("EMAIL_FROM"),
		IsProd:            getenv("NODE_ENV", getenv("GO_ENV", "development")) == "production",
		CreemTestMode:     getenv("CREEM_TEST_MODE", "true") == "true",
		CreemAPIKey:       os.Getenv("CREEM_API_KEY"),
		CreemWebhookSecrt: os.Getenv("CREEM_WEBHOOK_SECRET"),
		CreemProdStarter:  os.Getenv("CREEM_PRODUCT_STARTER"),
		CreemProdPro:      os.Getenv("CREEM_PRODUCT_PRO"),
		CreemProdBusiness: os.Getenv("CREEM_PRODUCT_BUSINESS"),
		OpenAIKey:         os.Getenv("OPENAI_API_KEY"),
		OpenAIBaseURL:     getenv("OPENAI_BASE_URL", "https://api.openai.com/v1"),
		TextModel:         getenv("TEXT_MODEL", "gpt-4o-mini"),
		VisionModel:       getenv("VISION_MODEL", "gpt-4o-mini"),
		ReplicateToken:    os.Getenv("REPLICATE_API_TOKEN"),
	}
}

func (c *Config) CreemAPIBase() string {
	if c.CreemTestMode {
		return "https://test-api.creem.io"
	}
	return "https://api.creem.io"
}

func (c *Config) PackProductID(packID string) string {
	switch packID {
	case "starter":
		return c.CreemProdStarter
	case "pro":
		return c.CreemProdPro
	case "business":
		return c.CreemProdBusiness
	}
	return ""
}

func getenv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func splitList(value string) []string {
	var out []string
	for _, item := range strings.FieldsFunc(value, func(r rune) bool { return r == ',' || r == ' ' }) {
		out = append(out, item)
	}
	return out
}
