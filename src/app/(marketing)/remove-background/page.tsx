import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n/server";
import { pageMetadata } from "@/lib/seo";
import { ToolPageShell } from "@/components/shared/tool-page-shell";
import { RemoveBgClient } from "@/components/tools/remove-bg-client";
import { getToolPageContent } from "@/lib/i18n/tool-content";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getToolPageContent("remove-bg");
  return pageMetadata("/remove-background", await getLocale(), content.name, content.intro);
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
