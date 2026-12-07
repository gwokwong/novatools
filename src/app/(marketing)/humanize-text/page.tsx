import type { Metadata } from "next";
import { ToolPageShell } from "@/components/shared/tool-page-shell";
import { HumanizeClient } from "@/components/tools/humanize-client";

export const metadata: Metadata = {
  title: "AI Humanizer — Rewrite AI Text to Sound Human",
  description:
    "Rewrite AI-generated text into natural, human-sounding writing. Keeps the meaning, kills the AI tells: uniform rhythm, clichés and template phrasing.",
  alternates: { canonical: "/humanize-text" },
};

export default function HumanizePage() {
  return (
    <ToolPageShell
      toolName="AI Humanizer"
      toolHref="/humanize-text"
      intro="Paste AI-generated text and get it rewritten with natural rhythm, varied sentence length and zero AI-tell phrases — same meaning, human voice."
      costLabel="2 credits / 1,000 words"
      howItWorks={[
        "Paste your AI-generated draft (blog post, product copy, email…).",
        "Choose the target tone: neutral, casual, professional or academic.",
        "The humanizer rewrites sentence-by-sentence: mixing short and long sentences, removing stock phrases like 'delve' and 'in today's fast-paced world', and adding natural imperfection.",
        "Review side-by-side, edit if needed, copy or download.",
      ]}
      faqs={[
        {
          q: "Will it pass AI detectors?",
          a: "The rewrite removes the patterns detectors key on, so scores usually drop dramatically — but we make no guarantee. Quality human-sounding writing is the goal; use our detector to verify.",
        },
        {
          q: "Does it preserve the meaning exactly?",
          a: "Yes — the instruction is strict meaning preservation. Facts, numbers and claims stay the same; only the phrasing changes.",
        },
        {
          q: "What languages work?",
          a: "The tool keeps the original language of your text and works best in English.",
        },
        {
          q: "How is it billed?",
          a: "2 credits per 1,000 words, rounded up. Failed runs are refunded automatically.",
        },
      ]}
    >
      <HumanizeClient />
    </ToolPageShell>
  );
}
