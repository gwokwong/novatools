import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n/server";
import { pageMetadata } from "@/lib/seo";
import { ToolPageShell } from "@/components/shared/tool-page-shell";
import { HeadshotClient } from "@/components/tools/headshot-client";
import { getToolPageContent } from "@/lib/i18n/tool-content";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getToolPageContent("headshot");
  return pageMetadata("/ai-headshot", await getLocale(), content.name, content.intro);
}

export default async function HeadshotPage() {
  const content = await getToolPageContent("headshot");
  return (
    <ToolPageShell
      toolName={content.name}
      toolHref="/ai-headshot"
      intro={content.intro}
      costLabel={content.cost}
      howItWorks={content.how}
      faqs={content.faqs}
    >
      <HeadshotClient />
    </ToolPageShell>
  );
}
