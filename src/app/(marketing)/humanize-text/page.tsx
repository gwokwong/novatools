import type { Metadata } from "next";
import { ToolPageShell } from "@/components/shared/tool-page-shell";
import { HumanizeClient } from "@/components/tools/humanize-client";
import { getToolPageContent } from "@/lib/i18n/tool-content";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getToolPageContent("humanize");
  return {
    title: content.name,
    description: content.intro,
    alternates: { canonical: "/humanize-text" },
  };
}

export default async function HumanizePage() {
  const content = await getToolPageContent("humanize");
  return (
    <ToolPageShell
      toolName={content.name}
      toolHref="/humanize-text"
      intro={content.intro}
      costLabel={content.cost}
      howItWorks={content.how}
      faqs={content.faqs}
    >
      <HumanizeClient />
    </ToolPageShell>
  );
}
