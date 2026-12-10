// Package ai ports src/lib/ai/text.ts: an OpenAI-compatible chat client with
// a deterministic mock fallback when no API key is configured.
package ai

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"regexp"
	"strings"
	"time"

	"novatools/server/internal/config"
)

type Message struct {
	Role    string `json:"role"` // system | user | assistant
	Content string `json:"content"`
}

type chatRequest struct {
	Model       string      `json:"model"`
	Temperature float64     `json:"temperature"`
	Messages    []Message   `json:"messages"`
	MaxTokens   int         `json:"max_tokens,omitempty"`
	RespFormat  *respFormat `json:"response_format,omitempty"`
}

type respFormat struct {
	Type string `json:"type"`
}

type chatResponse struct {
	Choices []struct {
		FinishReason string `json:"finish_reason"`
		Message      struct {
			Content string `json:"content"`
		} `json:"message"`
	} `json:"choices"`
}

func (r chatResponse) content() (string, error) {
	if len(r.Choices) == 0 || strings.TrimSpace(r.Choices[0].Message.Content) == "" {
		return "", errors.New("empty completion")
	}
	// Some compatible providers omit this field. An explicit truncation or
	// content filter must never be delivered and charged as a complete result.
	if reason := r.Choices[0].FinishReason; reason != "" && reason != "stop" {
		return "", fmt.Errorf("incomplete completion: %s", reason)
	}
	return r.Choices[0].Message.Content, nil
}

type imagePart struct {
	Type     string             `json:"type"`
	Text     string             `json:"text,omitempty"`
	ImageURL *imageURLContainer `json:"image_url,omitempty"`
}

type imageURLContainer struct {
	URL string `json:"url"`
}

type visionRequest struct {
	Model       string  `json:"model"`
	Temperature float64 `json:"temperature"`
	Messages    []struct {
		Role    string      `json:"role"`
		Content []imagePart `json:"content"`
	} `json:"messages"`
	RespFormat *respFormat `json:"response_format,omitempty"`
}

type Client struct{}

func IsTextConfigured(cfg *config.Config) bool { return cfg.OpenAIKey != "" }

func TextModel(cfg *config.Config) string { return cfg.TextModel }

func VisionModel(cfg *config.Config) string { return cfg.VisionModel }

// ChatComplete sends a chat completion; falls back to mock when no key.
func ChatComplete(cfg *config.Config, messages []Message, model string, temperature float64, jsonMode bool, maxTokens int) (string, error) {
	if !IsTextConfigured(cfg) {
		return mockComplete(messages), nil
	}
	if model == "" {
		model = TextModel(cfg)
	}
	reqBody := chatRequest{
		Model: model, Temperature: temperature, Messages: messages,
		MaxTokens: maxTokens,
	}
	if jsonMode {
		reqBody.RespFormat = &respFormat{Type: "json_object"}
	}
	buf, _ := json.Marshal(reqBody)
	body, err := postJSON(cfg, "/chat/completions", buf)
	if err != nil {
		return "", err
	}
	var parsed chatResponse
	if err := json.Unmarshal(body, &parsed); err != nil {
		return "", err
	}
	return parsed.content()
}

// VisionComplete sends one text prompt plus images; falls back to mock.
func VisionComplete(cfg *config.Config, prompt string, imageDataUrls []string, temperature float64, jsonMode bool) (string, error) {
	if !IsTextConfigured(cfg) {
		return mockVision(prompt, len(imageDataUrls)), nil
	}
	content := []imagePart{{Type: "text", Text: prompt}}
	for _, url := range imageDataUrls {
		content = append(content, imagePart{Type: "image_url", ImageURL: &imageURLContainer{URL: url}})
	}
	req := visionRequest{
		Model:       VisionModel(cfg),
		Temperature: temperature,
	}
	req.Messages = append(req.Messages, struct {
		Role    string      `json:"role"`
		Content []imagePart `json:"content"`
	}{Role: "user", Content: content})
	if jsonMode {
		req.RespFormat = &respFormat{Type: "json_object"}
	}
	buf, _ := json.Marshal(req)
	body, err := postJSON(cfg, "/chat/completions", buf)
	if err != nil {
		return "", err
	}
	var parsed chatResponse
	if err := json.Unmarshal(body, &parsed); err != nil {
		return "", err
	}
	return parsed.content()
}

func postJSON(cfg *config.Config, path string, body []byte) ([]byte, error) {
	client := &http.Client{Timeout: 180 * time.Second}
	req, err := http.NewRequest(http.MethodPost, strings.TrimRight(cfg.OpenAIBaseURL, "/")+path, bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", "Bearer "+cfg.OpenAIKey)
	req.Header.Set("Content-Type", "application/json")
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 300 {
		var raw bytes.Buffer
		_, _ = raw.ReadFrom(io.LimitReader(resp.Body, 64<<10))
		return nil, fmt.Errorf("Text AI request failed (%d): %.500s", resp.StatusCode, raw.String())
	}
	return io.ReadAll(resp.Body)
}

var fenceRe = regexp.MustCompile("(?s)```(?:json)?\\s*(.*?)```")

// ParseJSONResponse tolerates markdown fences and leading prose.
func ParseJSONResponse(raw string) (json.RawMessage, error) {
	text := strings.TrimSpace(raw)
	if m := fenceRe.FindStringSubmatch(text); m != nil {
		text = strings.TrimSpace(m[1])
	}
	start := strings.IndexAny(text, "[{")
	if start > 0 {
		text = text[start:]
	}
	if !json.Valid([]byte(text)) {
		return nil, errors.New("model did not return valid JSON")
	}
	return json.RawMessage(text), nil
}

// ---------------------------------------------------------------------------
// Mock responses (no API key) — mirrors the TS implementations.
// ---------------------------------------------------------------------------

func mockComplete(messages []Message) string {
	system, user := "", ""
	for _, m := range messages {
		if m.Role == "system" && system == "" {
			system = m.Content
		}
		if m.Role == "user" {
			user = m.Content
		}
	}
	userPreview := user
	if len(userPreview) > 300 {
		userPreview = userPreview[:300] + "…"
	}
	if strings.Contains(system, "JSON") || strings.Contains(user, "JSON") {
		out := map[string]any{
			"mock":          true,
			"note":          "Mock response: configure OPENAI_API_KEY to get real results.",
			"input_preview": truncate(user, 200),
		}
		b, _ := json.Marshal(out)
		return string(b)
	}
	return strings.Join([]string{
		"[Mock response — set OPENAI_API_KEY to enable real AI]",
		"",
		"You asked: " + userPreview,
		"",
		"This placeholder is returned because no text model API key is configured.",
		"Every other part of the app (credits, billing, storage) runs normally.",
	}, "\n")
}

func mockVision(prompt string, imageCount int) string {
	out := map[string]any{
		"mock":            true,
		"note":            "Mock vision response: configure OPENAI_API_KEY for real analysis.",
		"images_received": imageCount,
		"prompt_preview":  truncate(prompt, 200),
	}
	b, _ := json.Marshal(out)
	return string(b)
}

func truncate(s string, n int) string {
	if len(s) > n {
		return s[:n]
	}
	return s
}
