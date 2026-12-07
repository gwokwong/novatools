import { z } from "zod";
import { chatComplete, parseJsonResponse } from "@/lib/ai/text";
import { handleApi, requireSession } from "@/lib/api";
import { getBalance, refundCredits, spendCredits } from "@/lib/credits";
import { TOOL_COSTS } from "@/lib/pricing";

const bodySchema = z.object({
  resume: z.string().min(50).max(60_000),
  jobDescription: z.string().min(20).max(30_000),
  targetRole: z.string().max(200).optional().default(""),
});

export interface AtsResult {
  atsScore: number; // 0-100
  keywordMatchScore: number; // 0-100
  issues: { severity: "high" | "medium" | "low"; issue: string; fix: string }[];
  missingKeywords: string[];
  matchedKeywords: string[];
  optimizedResume: string; // markdown
  changesSummary: string[];
}

export async function POST(req: Request) {
  return handleApi(async () => {
    const session = await requireSession();
    const body = bodySchema.parse(await req.json());

    const cost = TOOL_COSTS.resume;
    const spend = spendCredits(session.userId, cost, "resume", {});

    try {
      const prompt = `You are an expert technical recruiter and ATS (Applicant Tracking System) specialist.

TASK: Score the resume against the job description, identify ATS problems, then rewrite
the resume to maximize the match WITHOUT inventing experience. You may rephrase,
reorder, and highlight genuinely held skills the candidate already lists.

JOB DESCRIPTION:
"""
${body.jobDescription.slice(0, 15_000)}
"""

RESUME:
"""
${body.resume.slice(0, 30_000)}
"""
${body.targetRole ? `\nTarget role: ${body.targetRole}` : ""}

Respond with JSON only:
{
  "atsScore": 0-100,            // overall match after optimization
  "keywordMatchScore": 0-100,   // JD keyword coverage
  "issues": [
    { "severity": "high"|"medium"|"low", "issue": "what's wrong", "fix": "how you fixed it" }
  ],
  "missingKeywords": ["JD keywords the resume genuinely lacks (cannot be added honestly)"],
  "matchedKeywords": ["important JD keywords now present"],
  "optimizedResume": "full rewritten resume in clean markdown: '# Name', '## Experience' with bullet points starting with strong action verbs, quantified results where the original had numbers, ATS-safe (no tables, no columns)",
  "changesSummary": ["3-6 bullets summarizing what you changed and why"]
}
Never fabricate employers, dates, degrees, or metrics.`;

      const raw = await chatComplete(prompt, {
        jsonMode: true,
        temperature: 0.4,
        maxTokens: 4000,
      });
      const result = parseJsonResponse<AtsResult>(raw);

      return {
        result: {
          atsScore: Math.max(0, Math.min(100, Math.round(result.atsScore ?? 0))),
          keywordMatchScore: Math.max(
            0,
            Math.min(100, Math.round(result.keywordMatchScore ?? 0)),
          ),
          issues: Array.isArray(result.issues) ? result.issues.slice(0, 15) : [],
          missingKeywords: (result.missingKeywords ?? []).slice(0, 30),
          matchedKeywords: (result.matchedKeywords ?? []).slice(0, 40),
          optimizedResume: result.optimizedResume ?? "",
          changesSummary: (result.changesSummary ?? []).slice(0, 8),
        },
        creditsSpent: cost,
        balance: getBalance(session.userId),
      };
    } catch (err) {
      refundCredits(session.userId, spend, "resume optimization failed");
      throw err;
    }
  });
}
