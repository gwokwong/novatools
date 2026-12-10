// Package ai image helpers: Replicate-backed background removal and headshot
// reference-photo editing, pure-Go image preprocessing, and mock fallbacks that mirror
// src/lib/ai/image.ts behavior when no token is configured.
package ai

import (
	"bytes"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"image"
	"image/color"
	"image/draw"
	"image/jpeg"
	"image/png"
	"io"
	"math"
	"net/http"
	"time"

	xdraw "golang.org/x/image/draw"
	_ "golang.org/x/image/webp"
	"novatools/server/internal/config"
)

const replicateAPI = "https://api.replicate.com/v1"

// 851-labs/background-remover: transparent PNG output with soft alpha.
const removeBGVersion = "a029dff38972b5fda4ec5d75d7d1cd25aeff621d2cf4946a41055d7db66b80bc"

func IsImageConfigured(cfg *config.Config) bool { return cfg.ReplicateToken != "" }

// ---------------------------------------------------------------------------
// Preprocessing (the Go counterpart of prepareImageForAi via sharp)
// ---------------------------------------------------------------------------

func decodeImage(data []byte) (image.Image, error) {
	if err := CheckImage(data); err != nil {
		return nil, err
	}
	img, err := jpeg.Decode(bytes.NewReader(data))
	if err == nil {
		return img, nil
	}
	img, err = png.Decode(bytes.NewReader(data))
	if err == nil {
		return img, nil
	}
	// Try generic (covers webp only if a decoder is registered; otherwise error)
	img, _, err = image.Decode(bytes.NewReader(data))
	if err != nil {
		return nil, fmt.Errorf("unsupported image format: %w", err)
	}
	return img, nil
}

// PrepareImage downscales to maxEdge (inside) and re-encodes as JPEG.
func PrepareImage(data []byte, maxEdge int) ([]byte, error) {
	src, err := decodeImage(data)
	if err != nil {
		return nil, err
	}
	bounds := src.Bounds()
	w, h := bounds.Dx(), bounds.Dy()
	scale := float64(maxEdge) / float64(max(w, h))
	if scale > 1 {
		scale = 1
	}
	nw, nh := max(1, int(float64(w)*scale)), max(1, int(float64(h)*scale))
	dst := image.NewRGBA(image.Rect(0, 0, nw, nh))
	xdraw.CatmullRom.Scale(dst, dst.Bounds(), src, bounds, draw.Over, nil)

	var buf bytes.Buffer
	if err := jpeg.Encode(&buf, dst, &jpeg.Options{Quality: 85}); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

// ---------------------------------------------------------------------------
// Background removal
// ---------------------------------------------------------------------------

type replicatePrediction struct {
	ID     string          `json:"id"`
	Status string          `json:"status"`
	Output json.RawMessage `json:"output"`
	Error  *string         `json:"error"`
}

func replicatePost(cfg *config.Config, path string, body any) (*replicatePrediction, error) {
	buf, _ := json.Marshal(body)
	req, err := http.NewRequest(http.MethodPost, replicateAPI+path, bytes.NewReader(buf))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", "Bearer "+cfg.ReplicateToken)
	req.Header.Set("Content-Type", "application/json")
	client := &http.Client{Timeout: 60 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 300 {
		var raw bytes.Buffer
		_, _ = raw.ReadFrom(io.LimitReader(resp.Body, 64<<10))
		return nil, fmt.Errorf("Replicate request failed (%d): %.500s", resp.StatusCode, raw.String())
	}
	var pred replicatePrediction
	if err := json.NewDecoder(resp.Body).Decode(&pred); err != nil {
		return nil, err
	}
	return &pred, nil
}

func replicateGet(cfg *config.Config, path string) (*replicatePrediction, error) {
	req, err := http.NewRequest(http.MethodGet, replicateAPI+path, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", "Bearer "+cfg.ReplicateToken)
	client := &http.Client{Timeout: 60 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 300 {
		return nil, fmt.Errorf("Replicate status request failed (%d)", resp.StatusCode)
	}
	var pred replicatePrediction
	if err := json.NewDecoder(resp.Body).Decode(&pred); err != nil {
		return nil, err
	}
	return &pred, nil
}

func waitForPrediction(cfg *config.Config, predictionID string) (*replicatePrediction, error) {
	deadline := time.Now().Add(10 * time.Minute)
	for {
		pred, err := replicateGet(cfg, "/predictions/"+predictionID)
		if err != nil {
			return nil, err
		}
		switch pred.Status {
		case "succeeded":
			return pred, nil
		case "failed", "canceled":
			msg := "Image generation failed"
			if pred.Error != nil {
				msg = *pred.Error
			}
			return nil, errors.New(msg)
		}
		if time.Now().After(deadline) {
			return nil, errors.New("Image generation timed out")
		}
		time.Sleep(2 * time.Second)
	}
}

// maxProviderImage bounds what a provider's output URL may stream into memory.
const maxProviderImage = 64 << 20

func fetchURLBytes(rawURL string) ([]byte, error) {
	client := &http.Client{Timeout: 120 * time.Second}
	resp, err := client.Get(rawURL)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 300 {
		return nil, fmt.Errorf("download failed (%d)", resp.StatusCode)
	}
	data, err := io.ReadAll(io.LimitReader(resp.Body, maxProviderImage+1))
	if err != nil {
		return nil, err
	}
	if len(data) > maxProviderImage {
		return nil, errors.New("provider image exceeds 64 MB")
	}
	// Provider URLs can return an error page or a truncated image with HTTP
	// 200. Decode the whole image before delivery, and match the promised PNG.
	img, err := decodeImage(data)
	if err != nil {
		return nil, fmt.Errorf("invalid provider image: %w", err)
	}
	var out bytes.Buffer
	if err := png.Encode(&out, img); err != nil {
		return nil, err
	}
	return out.Bytes(), nil
}

// RemoveBackground returns a transparent PNG via Replicate, or the radial
// mock when no token is configured.
func RemoveBackground(cfg *config.Config, data []byte, mimeType string) ([]byte, error) {
	if !IsImageConfigured(cfg) {
		return mockRemoveBackground(data)
	}
	dataURL := fmt.Sprintf("data:%s;base64,%s", mimeType, base64.StdEncoding.EncodeToString(data))
	pred, err := replicatePost(cfg, "/predictions", map[string]any{
		"version": removeBGVersion,
		"input":   map[string]any{"image": dataURL},
	})
	if err != nil {
		return nil, err
	}
	done, err := waitForPrediction(cfg, pred.ID)
	if err != nil {
		return nil, err
	}
	urls, err := predictionURLs(done.Output)
	if err != nil {
		return nil, err
	}
	if len(urls) == 0 {
		return nil, errors.New("Background removal returned no output")
	}
	return fetchURLBytes(urls[0])
}

// mockRemoveBackground keeps a feathered radial center as placeholder
// transparency (pixel-level counterpart of the sharp radial mask).
func mockRemoveBackground(data []byte) ([]byte, error) {
	src, err := decodeImage(data)
	if err != nil {
		return nil, err
	}
	bounds := src.Bounds()
	w, h := bounds.Dx(), bounds.Dy()
	dst := image.NewNRGBA(image.Rect(0, 0, w, h))
	draw.Draw(dst, dst.Bounds(), src, bounds.Min, draw.Src)

	cx, cy := float64(w)/2, float64(h)/2
	maxR := math.Hypot(cx, cy)
	inner := maxR * 0.60
	for y := 0; y < h; y++ {
		for x := 0; x < w; x++ {
			d := math.Hypot(float64(x)-cx, float64(y)-cy)
			var alpha float64
			switch {
			case d <= inner:
				alpha = 255
			case d >= maxR:
				alpha = 0
			default:
				t := (d - inner) / (maxR - inner)
				alpha = 255 * (1 - t)
			}
			idx := dst.PixOffset(x, y)
			dst.Pix[idx+3] = uint8(alpha)
		}
	}
	var buf bytes.Buffer
	if err := png.Encode(&buf, dst); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

// ---------------------------------------------------------------------------
// Headshot jobs
// ---------------------------------------------------------------------------

type HeadshotStyle struct {
	ID     string `json:"id"`
	Name   string `json:"name"`
	Prompt string `json:"prompt"`
}

var HeadshotStyles = []HeadshotStyle{
	{ID: "corporate", Name: "Corporate", Prompt: "professional corporate headshot, business suit, clean studio background, soft lighting, sharp focus, photorealistic"},
	{ID: "creative", Name: "Creative", Prompt: "modern creative professional portrait, smart casual outfit, colorful studio backdrop, cinematic lighting, photorealistic"},
	{ID: "outdoor", Name: "Outdoor", Prompt: "outdoor professional portrait, business casual, blurred urban background, natural golden-hour lighting, photorealistic"},
}

func FindHeadshotStyle(id string) (HeadshotStyle, bool) {
	for _, s := range HeadshotStyles {
		if s.ID == id {
			return s, true
		}
	}
	return HeadshotStyle{}, false
}

// GenerateHeadshot edits the actual reference photo, retaining identity. It
// uses the documented Kontext API, without fabricated LoRA weight URLs.
func GenerateHeadshot(cfg *config.Config, reference []byte, style HeadshotStyle, variation string) ([]byte, error) {
	if !IsImageConfigured(cfg) {
		return mockHeadshot(style)
	}
	pred, err := replicatePost(cfg, "/models/black-forest-labs/flux-kontext-pro/predictions", map[string]any{
		"input": map[string]any{
			"input_image":  "data:image/jpeg;base64," + base64.StdEncoding.EncodeToString(reference),
			"prompt":       "Transform this person's photo into a professional business headshot. Preserve their exact facial identity, age, skin tone and distinguishing features. " + style.Prompt + ", " + variation,
			"aspect_ratio": "1:1", "output_format": "png",
		},
	})
	if err != nil {
		return nil, err
	}
	done, err := waitForPrediction(cfg, pred.ID)
	if err != nil {
		return nil, err
	}
	urls, err := predictionURLs(done.Output)
	if err != nil || len(urls) == 0 {
		return nil, errors.New("Headshot generation returned no output")
	}
	return fetchURLBytes(urls[0])
}

func predictionURLs(raw json.RawMessage) ([]string, error) {
	var list []string
	if err := json.Unmarshal(raw, &list); err == nil {
		return list, nil
	}
	var single string
	if err := json.Unmarshal(raw, &single); err != nil {
		return nil, err
	}
	if single == "" {
		return nil, nil
	}
	return []string{single}, nil
}

// CheckImage rejects corrupt or oversized decoded images before allocating
// image buffers (a small compressed upload can expand to gigabytes).
func CheckImage(data []byte) error {
	cfg, _, err := image.DecodeConfig(bytes.NewReader(data))
	if err != nil {
		return fmt.Errorf("unsupported or corrupt image: %w", err)
	}
	if cfg.Width <= 0 || cfg.Height <= 0 || int64(cfg.Width)*int64(cfg.Height) > 25_000_000 {
		return errors.New("image exceeds 25 megapixels")
	}
	return nil
}

// MarketplaceImage places a transparent cutout on a square white canvas.
func MarketplaceImage(data []byte, size int, scale float64) ([]byte, error) {
	src, err := decodeImage(data)
	if err != nil {
		return nil, err
	}
	bounds := src.Bounds()
	// Trim transparent margins so fill ratios refer to the actual subject.
	minX, minY, maxX, maxY := bounds.Max.X, bounds.Max.Y, bounds.Min.X, bounds.Min.Y
	for y := bounds.Min.Y; y < bounds.Max.Y; y++ {
		for x := bounds.Min.X; x < bounds.Max.X; x++ {
			_, _, _, a := src.At(x, y).RGBA()
			if a > 0x1000 {
				minX = min(minX, x)
				minY = min(minY, y)
				maxX = max(maxX, x+1)
				maxY = max(maxY, y+1)
			}
		}
	}
	if minX >= maxX || minY >= maxY {
		return nil, errors.New("empty cutout")
	}
	bounds = image.Rect(minX, minY, maxX, maxY)
	inner := float64(size) * scale
	ratio := inner / float64(max(bounds.Dx(), bounds.Dy()))
	w, h := max(1, int(float64(bounds.Dx())*ratio)), max(1, int(float64(bounds.Dy())*ratio))
	dst := image.NewRGBA(image.Rect(0, 0, size, size))
	draw.Draw(dst, dst.Bounds(), image.NewUniform(color.White), image.Point{}, draw.Src)
	rect := image.Rect((size-w)/2, (size-h)/2, (size-w)/2+w, (size-h)/2+h)
	xdraw.CatmullRom.Scale(dst, rect, src, bounds, draw.Over, nil)
	var out bytes.Buffer
	if err := jpeg.Encode(&out, dst, &jpeg.Options{Quality: 92}); err != nil {
		return nil, err
	}
	return out.Bytes(), nil
}

// mockHeadshot draws a two-stop gradient portrait placeholder.
func mockHeadshot(style HeadshotStyle) ([]byte, error) {
	palettes := map[string][2]color.RGBA{
		"corporate": {{0x1e, 0x3a, 0x5f, 0xff}, {0x64, 0x74, 0x8b, 0xff}},
		"creative":  {{0x7c, 0x3a, 0xed, 0xff}, {0xf5, 0x9e, 0x0b, 0xff}},
		"outdoor":   {{0x16, 0x65, 0x34, 0xff}, {0xfb, 0xbf, 0x24, 0xff}},
	}
	pal, ok := palettes[style.ID]
	if !ok {
		pal = [2]color.RGBA{{0x33, 0x41, 0x55, 0xff}, {0x94, 0xa3, 0xb8, 0xff}}
	}
	const size = 512
	dst := image.NewRGBA(image.Rect(0, 0, size, size))
	// diagonal gradient
	for y := 0; y < size; y++ {
		for x := 0; x < size; x++ {
			t := (float64(x) + float64(y)) / (2 * size)
			r := lerp(pal[0].R, pal[1].R, t)
			g := lerp(pal[0].G, pal[1].G, t)
			b := lerp(pal[0].B, pal[1].B, t)
			dst.Set(x, y, color.RGBA{r, g, b, 255})
		}
	}
	// head + shoulders silhouette
	white := color.RGBA{255, 255, 255, 220}
	cx, cy, r := float64(size/2), float64(size*2/5), float64(size/7)
	for y := 0; y < size; y++ {
		for x := 0; x < size; x++ {
			inHead := math.Hypot(float64(x)-cx, float64(y)-cy) <= r
			inBody := y > size*72/100 &&
				math.Abs(float64(x)-cx) <= float64(size)*0.28*(float64(y-size*72/100)/float64(size)*2.2+0.35)
			if inHead || inBody {
				dst.Set(x, y, white)
			}
		}
	}
	var buf bytes.Buffer
	if err := png.Encode(&buf, dst); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

func lerp(a, b uint8, t float64) uint8 {
	return uint8(math.Round(float64(a) + (float64(b)-float64(a))*t))
}
