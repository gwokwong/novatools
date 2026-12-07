import type { Metadata } from "next";
import { ToolPageShell } from "@/components/shared/tool-page-shell";
import { ResumeClient } from "@/components/tools/resume-client";
import { getToolPageContent } from "@/lib/i18n/tool-content";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getToolPageContent("resume");
  return {
    title: content.name,
    description: content.intro,
    alternates: { canonical: "/resume-optimizer" },
  };
}

export default async function ResumePage() {
  const content = await getToolPageContent("resume");
  return (
    <ToolPageShell
      toolName={content.name}
      toolHref="/resume-optimizer"
      intro={content.intro}
      costLabel={content.cost}
      howItWorks={content.how}
      faqs={content.faqs}
    >
      <ResumeClient />
    </ToolPageShell>
  );
}
