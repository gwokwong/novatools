import { z } from "zod";
import { chatComplete } from "@/lib/ai/text";
import { handleApi, requireSession } from "@/lib/api";
import { getBalance, refundCredits, spendCredits } from "@/lib/credits";
import { TOOL_COSTS } from "@/lib/pricing";

const bodySchema = z.object({
  companyName: z.string().min(1).max(200),
  website: z.string().max(300).optional().default(""),
  contactEmail: z.string().email().max(200).optional().default(""),
  siteType: z.enum(["website", "saas", "ecommerce", "mobile-app", "blog"]),
  dataCollected: z
    .array(z.enum(["analytics", "cookies", "payment", "account", "marketing"]))
    .min(1),
  jurisdictions: z.array(z.enum(["gdpr", "ccpa"])).min(1),
});

const sectionGuide: Record<string, string> = {
  analytics: "analytics tools (e.g. page views, usage events)",
  cookies: "cookies and similar tracking technologies",
  payment: "payment processing via third-party processors (no card data stored on our servers)",
  account: "account registration data (email, profile details)",
  marketing: "marketing communications and newsletter subscriptions",
};

export async function POST(req: Request) {
  return handleApi(async () => {
    const session = await requireSession();
    const body = bodySchema.parse(await req.json());

    const cost = TOOL_COSTS.policy;
    const spend = spendCredits(session.userId, cost, "policy", {
      siteType: body.siteType,
    });

    try {
      const dataDesc = body.dataCollected.map((d) => sectionGuide[d]).join("; ");
      const jurisdictionGuide = [
        body.jurisdictions.includes("gdpr") &&
          "Include a GDPR section: legal bases for processing, data subject rights (access, rectification, erasure, portability, objection), right to lodge a complaint with a supervisory authority",
        body.jurisdictions.includes("ccpa") &&
          "Include a CCPA/CPRA section: categories of personal information collected, right to know, right to delete, right to opt out of sale/sharing (state plainly whether personal information is sold), non-discrimination",
      ]
        .filter(Boolean)
        .join("\n- ");

      const prompt = `Generate two legal documents in clean markdown for the following business.

Company: ${body.companyName}
Website: ${body.website || "(not provided)"}
Contact email: ${body.contactEmail || "(not provided)"}
Business type: ${body.siteType}
Data practices: ${dataDesc}

PRIVACY POLICY must cover, in professional plain English:
- What data is collected and why
- How data is used, shared, and retained
- Third-party processors and payment providers
- Data security measures (general)
- Children's privacy
- Changes to the policy
- Contact information
${jurisdictionGuide ? `- ${jurisdictionGuide}` : ""}

TERMS OF SERVICE must cover:
- Acceptance of terms and eligibility
- Description of the service
- Accounts and acceptable use
- Payments/billing and refunds (for paid features: credits may be used as applicable)
- Intellectual property
- Disclaimers and limitation of liability
- Termination
- Governing law placeholder ("[State/Country]")
- Contact information

Rules:
- Replace every unknown detail with a clearly marked placeholder like [YOUR STATE] — never invent facts
- Output format: START with the exact line "=== PRIVACY POLICY ===", give the full privacy policy in markdown,
  then the exact line "=== TERMS OF SERVICE ===", then the full terms in markdown
- No commentary before or after`;

      const raw = await chatComplete(prompt, {
        temperature: 0.3,
        maxTokens: 6000,
      });

      const split = (doc: string) => {
        const idx = doc.indexOf("=== TERMS OF SERVICE ===");
        if (idx === -1) return { privacy: doc.trim(), terms: "" };
        return {
          privacy: doc.slice(0, idx).trim(),
          terms: doc.slice(idx + "=== TERMS OF SERVICE ===".length).trim(),
        };
      };
      const { privacy, terms } = split(raw);

      return {
        privacyPolicy: privacy,
        termsOfService: terms,
        creditsSpent: cost,
        balance: getBalance(session.userId),
      };
    } catch (err) {
      refundCredits(session.userId, spend, "policy generation failed");
      throw err;
    }
  });
}
