import { z } from "zod";
import { chatComplete, parseJsonResponse } from "@/lib/ai/text";
import { handleApi, requireSession } from "@/lib/api";
import { getBalance, refundCredits, spendCredits } from "@/lib/credits";
import { TOOL_COSTS } from "@/lib/pricing";

const platforms = [
  "instagram",
  "tiktok",
  "ad-headlines",
  "product-description",
  "hashtags",
] as const;

const bodySchema = z.object({
  productName: z.string().min(1).max(200),
  productDescription: z.string().min(1).max(4000),
  audience: z.string().max(500).optional().default(""),
  tone: z.enum(["friendly", "premium", "playful", "bold", "minimal"]).default("friendly"),
  platforms: z.array(z.enum(platforms)).min(1).max(5),
});

export interface CopyVariant {
  text: string;
}

export interface CopyPlatformResult {
  platform: string;
  variants: CopyVariant[];
}

export async function POST(req: Request) {
  return handleApi(async () => {
    const session = await requireSession();
    const body = bodySchema.parse(await req.json());

    const cost = TOOL_COSTS.copy;
    const spend = spendCredits(session.userId, cost, "copy", {
      platforms: body.platforms,
    });

    try {
      const platformGuide: Record<(typeof platforms)[number], string> = {
        instagram:
          "Instagram caption: strong first line hook, 2-4 short lines, 1 emoji at most, natural voice, no hashtag spam",
        tiktok:
          "TikTok script hook (first 3 seconds): spoken-style opening line that creates curiosity, max 25 words",
        "ad-headlines":
          "Ad headlines: 5 punchy headlines under 30 characters each, benefit-first, no clickbait lies",
        "product-description":
          "Product description: 60-100 words, benefit-led bullets avoided, flowing copy that sells the outcome",
        hashtags:
          "Hashtags: 12-15 relevant hashtags mixing broad and niche tags, comma-separated, no banned/generic spam tags",
      };

      const prompt = `You are a senior DTC e-commerce copywriter.

Product: ${body.productName}
Description: ${body.productDescription}
Target audience: ${body.audience || "general consumers"}
Tone: ${body.tone}

For EACH of these formats, write exactly 5 distinct variants:
${body.platforms.map((p) => `- ${platformGuide[p]}`).join("\n")}

Respond with JSON only:
{
  "results": [
    { "platform": "<platform name>", "variants": [ { "text": "..." }, ... exactly 5 ] }
  ]
}
Use these exact platform keys: ${body.platforms.map((p) => `"${p}"`).join(", ")}
Every variant must be ready to publish with zero edits. No placeholders.`;

      const raw = await chatComplete(prompt, { jsonMode: true, temperature: 0.9 });
      const parsed = parseJsonResponse<{ results: CopyPlatformResult[] }>(raw);
      const results = (parsed.results ?? [])
        .filter((r) => r && typeof r.platform === "string" && Array.isArray(r.variants))
        .map((r) => ({
          platform: r.platform,
          variants: r.variants
            .filter((v) => v && typeof v.text === "string" && v.text.trim())
            .slice(0, 5),
        }));

      return {
        results,
        creditsSpent: cost,
        balance: getBalance(session.userId),
      };
    } catch (err) {
      refundCredits(session.userId, spend, "copy generation failed");
      throw err;
    }
  });
}
