import { z } from "zod";
import { chatComplete, parseJsonResponse } from "@/lib/ai/text";
import { handleApi, requireSession } from "@/lib/api";
import { getBalance, refundCredits, spendCredits } from "@/lib/credits";
import { toolCost } from "@/lib/pricing";

// Keep in sync with the prompt slice below — users are billed for the whole
// input, so the model must actually read all of it.
const MAX_TEXT_CHARS = 60_000;

const bodySchema = z.object({
  text: z.string().min(1).max(MAX_TEXT_CHARS),
});

export interface DetectSentence {
  text: string;
  aiProbability: number; // 0-100
}

export interface DetectResult {
  score: number; // overall 0-100 likelihood of AI generation
  verdict: "human" | "mixed" | "likely-ai";
  sentences: DetectSentence[];
  notes: string;
}

export async function POST(req: Request) {
  return handleApi(async () => {
    const session = await requireSession();
    const { text } = bodySchema.parse(await req.json());

    const cost = toolCost("detect", { words: text });
    const spend = spendCredits(session.userId, cost, "detect", {
      chars: text.length,
    });

    try {
      const prompt = `You are an AI-content forensics assistant. Estimate how likely the
following text was generated (fully or partially) by a large language model.

Judge on: uniform sentence rhythm, generic hedging phrases, template-like transitions,
low burstiness, absence of personal voice, over-polished structure.

TEXT:
"""
${text}
"""

Respond with JSON only:
{
  "score": 0-100,               // overall likelihood the text is AI-generated
  "verdict": "human"|"mixed"|"likely-ai",
  "sentences": [                 // EVERY sentence, in original order
    { "text": "exact sentence text", "aiProbability": 0-100 }
  ],
  "notes": "2-3 sentences explaining the strongest signals you found"
}
Split sentences exactly as they appear. Never merge or rewrite them.`;

      const raw = await chatComplete(prompt, { jsonMode: true, temperature: 0.2 });
      const result = parseJsonResponse<DetectResult>(raw);
      return {
        result: {
          score: Math.max(0, Math.min(100, Math.round(result.score ?? 0))),
          verdict: result.verdict ?? "mixed",
          sentences: (result.sentences ?? [])
            .filter((s) => s && typeof s.text === "string")
            .slice(0, 500)
            .map((s) => ({
              text: s.text,
              aiProbability: Math.max(0, Math.min(100, Math.round(s.aiProbability ?? 0))),
            })),
          notes: result.notes ?? "",
        },
        creditsSpent: cost,
        balance: getBalance(session.userId),
      };
    } catch (err) {
      refundCredits(session.userId, spend, "detect failed");
      throw err;
    }
  });
}
