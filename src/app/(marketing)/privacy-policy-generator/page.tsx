import type { Metadata } from "next";
import { ToolPageShell } from "@/components/shared/tool-page-shell";
import { PolicyClient } from "@/components/tools/policy-client";

export const metadata: Metadata = {
  title: "Privacy Policy & Terms Generator — GDPR/CCPA-Aware in Minutes",
  description:
    "Generate a professional Privacy Policy and Terms of Service for your website, SaaS or store. GDPR and CCPA sections included. Download as markdown.",
  alternates: { canonical: "/privacy-policy-generator" },
};

export default function PolicyGeneratorPage() {
  return (
    <ToolPageShell
      toolName="Privacy Policy & Terms Generator"
      toolHref="/privacy-policy-generator"
      intro="Launch-day legal pages without the lawyer bill. Answer six questions, get a Privacy Policy and Terms of Service tailored to your business, with GDPR and CCPA sections."
      costLabel="5 credits / both documents"
      howItWorks={[
        "Enter your company name, website and contact email.",
        "Choose your business type: website, SaaS, e-commerce, app or blog.",
        "Check what data you collect — analytics, cookies, payments, accounts, marketing.",
        "Pick jurisdictions (GDPR and/or CCPA) and generate both documents. Download as markdown and have counsel review before publishing.",
      ]}
      faqs={[
        {
          q: "Are these documents legally binding and complete?",
          a: "They are professional drafts covering the standard sections — a strong starting point, not a substitute for legal advice. Have a lawyer review before publishing, especially for sensitive data.",
        },
        {
          q: "What if I collect special categories of data?",
          a: "For health, biometric, financial or children's data you need tailored legal drafting — this generator is not sufficient on its own.",
        },
        {
          q: "What jurisdictions are covered?",
          a: "GDPR (EU) and CCPA/CPRA (California) sections are generated based on your selection.",
        },
        {
          q: "Do placeholders remain in the text?",
          a: "Unknown details are marked clearly as [PLACEHOLDER] so nothing is silently invented. Fill them in before publishing.",
        },
      ]}
    >
      <PolicyClient />
    </ToolPageShell>
  );
}
