package api

import (
	"encoding/base64"
	"errors"
	"fmt"
	"os"

	"github.com/gin-gonic/gin"
	"novatools/server/internal/ai"
	"novatools/server/internal/auth"
)

type imageRequest struct {
	Image string `json:"imageBase64" binding:"required,min=50,max=15728640"`
	Mime  string `json:"mimeType" binding:"required,oneof=image/png image/jpeg image/webp"`
}

func imageBytes(encoded string) ([]byte, error) {
	data, err := base64.StdEncoding.DecodeString(encoded)
	if err != nil {
		return nil, errors.New("invalid base64 image")
	}
	if len(data) > 10<<20 {
		return nil, errors.New("image exceeds 10 MB")
	}
	if err := ai.CheckImage(data); err != nil {
		return nil, err
	}
	return data, nil
}
func (h *Handlers) saveImage(c *gin.Context, data []byte, mime, purpose string) (gin.H, error) {
	id, err := h.Storage.Save(auth.From(c).UserID, data, mime, "result:"+purpose)
	if err != nil {
		return nil, err
	}
	return gin.H{"fileId": id, "imageUrl": "/api/files/" + id}, nil
}
func (h *Handlers) removeBG(c *gin.Context) {
	var b imageRequest
	if !bind(c, &b) {
		return
	}
	data, err := imageBytes(b.Image)
	if err != nil {
		fail(c, 400, err.Error())
		return
	}
	h.runTool(c, "remove-bg", CostRemoveBG, !ai.IsImageConfigured(h.CFG), func() (gin.H, error) {
		out, err := ai.RemoveBackground(h.CFG, data, b.Mime)
		if err != nil {
			return nil, err
		}
		return h.saveImage(c, out, "image/png", "remove-bg")
	})
}
func (h *Handlers) serveFile(c *gin.Context) {
	data, mime, err := h.Storage.Read(auth.From(c).UserID, c.Param("id"))
	if errors.Is(err, os.ErrNotExist) {
		fail(c, 404, "File not found")
		return
	}
	if err != nil {
		fail(c, 500, "Could not read file")
		return
	}
	c.Header("X-Content-Type-Options", "nosniff")
	c.Data(200, mime, data)
}

type marketplace struct {
	Rules  string
	Canvas int
	Scale  float64
}

var marketplaces = map[string]marketplace{
	"amazon":  {"Pure white background RGB 255,255,255; product fills at least 85%; longest edge at least 1000px (1600+ for zoom); no text, watermarks, unrelated props; sharp focus.", 2000, .85},
	"ebay":    {"At least 500px longest edge, 1600+ recommended; clean background; no watermarks, borders, promotional text or main-image collages.", 1600, .9},
	"etsy":    {"Recommended at least 2000px wide; uncluttered product image; no watermarks/text; lifestyle context allowed with product dominant.", 2000, .85},
	"shopify": {"Square 2048x2048 recommended; consistent background; no watermarks/text; centered product with even margins.", 2048, .85},
}

type complianceRequest struct {
	imageRequest
	Marketplace string `json:"marketplace" binding:"required,oneof=amazon ebay etsy shopify"`
}
type complianceResult struct {
	Score   int    `json:"score"`
	Verdict string `json:"verdict"`
	Issues  []struct {
		Rule     string `json:"rule"`
		Severity string `json:"severity"`
		Message  string `json:"message"`
	} `json:"issues"`
	Summary string `json:"summary"`
}

func (h *Handlers) complianceAnalyze(c *gin.Context) {
	var b complianceRequest
	if !bind(c, &b) {
		return
	}
	data, err := imageBytes(b.Image)
	if err != nil {
		fail(c, 400, err.Error())
		return
	}
	mock := !ai.IsTextConfigured(h.CFG)
	h.runTool(c, "compliance", CostCompliance, mock, func() (gin.H, error) {
		r := complianceResult{Score: 0, Verdict: "warning", Summary: "Demo only — this image has not been checked. Configure vision AI for an actual assessment."}
		r.Issues = make([]struct {
			Rule     string `json:"rule"`
			Severity string `json:"severity"`
			Message  string `json:"message"`
		}, 0)
		if !mock {
			prepared, err := ai.PrepareImage(data, 1600)
			if err != nil {
				return nil, err
			}
			prompt := fmt.Sprintf(`Audit this %s product image using these rules: %s. The uploaded original has %d bytes; do not infer original pixel dimensions from the resized vision image. Return JSON {"score":0-100,"verdict":"pass|warning|fail","issues":[{"rule":"...","severity":"high|medium|low","message":"..."}],"summary":"practical explanation; evaluation is guidance only"}. Only list failed rules.`, b.Marketplace, marketplaces[b.Marketplace].Rules, len(data))
			raw, err := ai.VisionComplete(h.CFG, prompt, []string{"data:image/jpeg;base64," + base64.StdEncoding.EncodeToString(prepared)}, .2, true)
			if err != nil {
				return nil, err
			}
			r = complianceResult{}
			if err := decodeResult(raw, &r); err != nil {
				return nil, err
			}
			if !oneOf(r.Verdict, "pass", "warning", "fail") || r.Issues == nil || r.Summary == "" {
				return nil, errors.New("invalid compliance result")
			}
		}
		r.Score = max(0, min(100, r.Score))
		return gin.H{"result": r}, nil
	})
}
func (h *Handlers) complianceFix(c *gin.Context) {
	var b complianceRequest
	if !bind(c, &b) {
		return
	}
	data, err := imageBytes(b.Image)
	if err != nil {
		fail(c, 400, err.Error())
		return
	}
	h.runTool(c, "compliance-fix", ComplianceFixCost, !ai.IsImageConfigured(h.CFG), func() (gin.H, error) {
		cutout, err := ai.RemoveBackground(h.CFG, data, b.Mime)
		if err != nil {
			return nil, err
		}
		spec := marketplaces[b.Marketplace]
		fixed, err := ai.MarketplaceImage(cutout, spec.Canvas, spec.Scale)
		if err != nil {
			return nil, err
		}
		return h.saveImage(c, fixed, "image/jpeg", "compliance-fix")
	})
}
