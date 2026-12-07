import sharp from "sharp";
import { z } from "zod";
import { visionComplete, parseJsonResponse } from "@/lib/ai/text";
import { prepareImageForAi, removeBackground } from "@/lib/ai/image";
import { handleApi, requireSession } from "@/lib/api";
import { getBalance, refundCredits, spendCredits } from "@/lib/credits";
import { getMarketplace } from "@/lib/marketplace";
import { TOOL_COSTS } from "@/lib/pricing";
import { saveFile } from "@/lib/storage";

const bodySchema = z.object({
  imageBase64: z.string().min(50).max(15 * 1024 * 1024),
  mimeType: z.enum(["image/png", "image/jpeg", "image/webp"]),
  marketplace: z.enum(["amazon", "ebay", "etsy", "shopify"]),
});

interface ComplianceResult {
  score: number; // 0-100
  verdict: "pass" | "warning" | "fail";
  issues: {
    rule: string;
    severity: "high" | "medium" | "low";
    message: string;
  }[];
  summary: string;
}

export async function POST(req: Request) {
  return handleApi(async () => {
    const session = await requireSession();
    const body = bodySchema.parse(await req.json());
    const spec = getMarketplace(body.marketplace);
    if (!spec) throw new Error("Unknown marketplace");

    const cost = TOOL_COSTS.compliance;
    const spend = spendCredits(session.userId, cost, "compliance", {
      marketplace: body.marketplace,
    });

    try {
      // Cap the payload sent to the vision API (large uploads would fail).
      const prepared = await prepareImageForAi(body.imageBase64, body.mimeType);
      const dataUrl = `data:${prepared.mimeType};base64,${prepared.base64}`;
      const prompt = `You are an e-commerce product image compliance auditor for ${spec.name}.
Check the attached product image against each rule below, using the actual image content.

Rules:
${spec.rules.map((r, i) => `${i + 1}. ${r}`).join("\n")}

Also measure practical facts from the image where possible (background color, visible
watermarks/text, props, framing).

Respond with JSON only, in this exact shape:
{
  "score": 0-100,              // 100 = fully compliant
  "verdict": "pass"|"warning"|"fail",
  "issues": [
    { "rule": "short rule name", "severity": "high"|"medium"|"low", "message": "what is wrong and why it matters" }
  ],
  "summary": "one-paragraph plain-English summary for the seller"
}
If a rule passes, do not list it as an issue. Be specific and practical.`;

      const raw = await visionComplete(prompt, [dataUrl], {
        jsonMode: true,
        temperature: 0.2,
      });
      const result = parseJsonResponse<ComplianceResult>(raw);
      return {
        result: {
          score: Math.max(0, Math.min(100, Math.round(result.score ?? 0))),
          verdict: result.verdict ?? "fail",
          issues: Array.isArray(result.issues) ? result.issues.slice(0, 20) : [],
          summary: result.summary ?? "",
        },
        creditsSpent: cost,
        balance: getBalance(session.userId),
      };
    } catch (err) {
      refundCredits(session.userId, spend, "compliance analysis failed");
      throw err;
    }
  });
}

const fixSchema = z.object({
  imageBase64: z.string().min(50).max(15 * 1024 * 1024),
  mimeType: z.enum(["image/png", "image/jpeg", "image/webp"]),
  marketplace: z.enum(["amazon", "ebay", "etsy", "shopify"]),
});

/**
 * One-click fix: cut out the product, place it on the marketplace's required
 * white background at the recommended canvas size and fill ratio.
 */
export async function PUT(req: Request) {
  return handleApi(async () => {
    const session = await requireSession();
    const body = fixSchema.parse(await req.json());
    const spec = getMarketplace(body.marketplace);
    if (!spec) throw new Error("Unknown marketplace");

    const cost = TOOL_COSTS.compliance; // fix is charged the same as analysis
    const spend = spendCredits(session.userId, cost, "compliance-fix", {
      marketplace: body.marketplace,
    });

    try {
      const cutout = await removeBackground(body.imageBase64, body.mimeType);
      const canvas = spec.fix.canvasSize;
      const inner = Math.round(canvas * spec.fix.contentScale);
      const resized = await sharp(cutout)
        .resize(inner, inner, { fit: "inside", withoutEnlargement: false })
        .toBuffer();
      const metadata = await sharp(resized).metadata();
      const left = Math.round((canvas - (metadata.width ?? inner)) / 2);
      const top = Math.round((canvas - (metadata.height ?? inner)) / 2);

      const fixed = await sharp({
        create: {
          width: canvas,
          height: canvas,
          channels: 3,
          background: spec.fix.background,
        },
      })
        .composite([{ input: resized, left, top }])
        .jpeg({ quality: 92 })
        .toBuffer();

      const saved = await saveFile(
        session.userId,
        fixed,
        "image/jpeg",
        "result:compliance-fix",
      );
      return {
        fileId: saved.id,
        imageUrl: `/api/files/${saved.id}`,
        creditsSpent: cost,
        balance: getBalance(session.userId),
      };
    } catch (err) {
      refundCredits(session.userId, spend, "compliance fix failed");
      throw err;
    }
  });
}
