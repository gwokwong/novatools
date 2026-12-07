import { z } from "zod";
import { chatComplete } from "@/lib/ai/text";
import { handleApi, requireSession } from "@/lib/api";
import { getBalance, refundCredits, spendCredits } from "@/lib/credits";
import { toolCost } from "@/lib/pricing";
import { countWords } from "@/lib/utils";

// Keep in sync with the prompt slice below — users are billed for the whole
// input, so the model must actually rewrite all of it.
const MAX_TEXT_CHARS = 60_000;

const bodySchema = z.object({
  text: z.string().min(1).max(MAX_TEXT_CHARS),
  tone: z
    .enum(["neutral", "casual", "professional", "academic"])
    .optional()
    .default("neutral"),
  language: z.string().max(30).optional(),
});

export async function POST(req: Request) {
  return handleApi(async () => {
    const session = await requireSession();
    const { text, tone, language } = bodySchema.parse(await req.json());

    const cost = toolCost("humanize", { words: text });
    const spend = spendCredits(session.userId, cost, "humanize", {
      chars: text.length,
    });

    try {
      const prompt = `Rewrite the following text so it reads as if a thoughtful human wrote it,
while preserving the exact meaning, facts and roughly the same length.

Techniques to apply:
- Vary sentence length aggressively (mix short punchy sentences with longer ones)
- Remove AI-tell phrases: "delve", "landscape", "tapestry", "in today's fast-paced world",
  "it is important to note", "furthermore/moreover" chains, rule-of-three patterns
- Prefer concrete wording over abstract filler
- Allow natural imperfection: contractions, occasional sentence fragments
- Keep the original ${language ?? "language"} of the text
- Target tone: ${tone}

Do not add commentary. Output ONLY the rewritten text.

TEXT:
"""
${text}
"""`;

      const rewritten = (
        await chatComplete(prompt, { temperature: 0.8 })
      )
        .trim()
        .replace(/^"""\s*/, "")
        .replace(/\s*"""$/, "");

      return {
        rewritten,
        wordCount: countWords(rewritten),
        creditsSpent: cost,
        balance: getBalance(session.userId),
      };
    } catch (err) {
      refundCredits(session.userId, spend, "humanize failed");
      throw err;
    }
  });
}
