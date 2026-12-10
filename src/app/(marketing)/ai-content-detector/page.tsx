import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n/server";
import { pageMetadata } from "@/lib/seo";
import { ToolPageShell } from "@/components/shared/tool-page-shell";
import { DetectClient } from "@/components/tools/detect-client";
import { getToolPageContent } from "@/lib/i18n/tool-content";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getToolPageContent("detect");
  return pageMetadata("/ai-content-detector", await getLocale(), content.name, content.intro);
}

export default async function DetectPage() {
  const content = await getToolPageContent("detect");
  return (
    <ToolPageShell
      toolName={content.name}
      toolHref="/ai-content-detector"
      intro={content.intro}
      costLabel={content.cost}
      howItWorks={content.how}
      faqs={content.faqs}
    >
      <DetectClient />
    </ToolPageShell>
  );
}
