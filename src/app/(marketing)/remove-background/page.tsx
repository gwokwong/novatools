import type { Metadata } from "next";
import { ToolPageShell } from "@/components/shared/tool-page-shell";
import { RemoveBgClient } from "@/components/tools/remove-bg-client";
import { getToolPageContent } from "@/lib/i18n/tool-content";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getToolPageContent("remove-bg");
  return {
    title: content.name,
    description: content.intro,
    alternates: { canonical: "/remove-background" },
  };
}

export default async function RemoveBgPage() {
  const content = await getToolPageContent("remove-bg");
  return (
    <ToolPageShell
      toolName={content.name}
      toolHref="/remove-background"
      intro={content.intro}
      costLabel={content.cost}
      howItWorks={content.how}
      faqs={content.faqs}
    >
      <RemoveBgClient />
    </ToolPageShell>
  );
}
