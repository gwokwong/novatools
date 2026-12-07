import type { Metadata } from "next";
import { ToolPageShell } from "@/components/shared/tool-page-shell";
import { ResumeClient } from "@/components/tools/resume-client";

export const metadata: Metadata = {
  title: "Resume ATS Optimizer — Score & Tailor Your Resume to Any Job",
  description:
    "Score your resume against a job description, find ATS issues and missing keywords, and get an optimized, ATS-safe rewrite. Export as markdown or PDF.",
  alternates: { canonical: "/resume-optimizer" },
};

export default function ResumeOptimizerPage() {
  return (
    <ToolPageShell
      toolName="Resume & ATS Optimizer"
      toolHref="/resume-optimizer"
      intro="Most resumes are filtered out by ATS software before a human sees them. Paste your resume and the job description — get an ATS score, keyword analysis, and an optimized rewrite."
      costLabel="10 credits / run"
      howItWorks={[
        "Paste your current resume text and the job description you're targeting.",
        "Get an ATS score and keyword-match score with every issue explained.",
        "See which JD keywords you already match and which you genuinely lack.",
        "Receive a rewritten, ATS-safe resume (markdown) — export as .md or print to PDF. Nothing is fabricated; only honest rephrasing and reordering.",
      ]}
      faqs={[
        {
          q: "Does it invent experience to match the job?",
          a: "No. The optimizer rephrases, reorders and highlights skills you already list. Keywords you genuinely lack are flagged separately so you can address them honestly.",
        },
        {
          q: "What makes a resume ATS-safe?",
          a: "Standard section headings, no tables or columns, no headers/footers with critical info, action-verb bullets, and keywords that mirror the job description.",
        },
        {
          q: "How do I export a PDF?",
          a: "Use the 'Print / Save PDF' button — your browser's print dialog lets you save the formatted resume as a PDF.",
        },
        {
          q: "Can I run it multiple times for different jobs?",
          a: "Yes — each run is tailored to one job description. Run it again with a different JD for each application (10 credits per run).",
        },
      ]}
    >
      <ResumeClient />
    </ToolPageShell>
  );
}
