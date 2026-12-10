import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n/server";
import { pageMetadata } from "@/lib/seo";
import { ToolPageShell } from "@/components/shared/tool-page-shell";
import { CopyClient } from "@/components/tools/copy-client";
import { getToolPageContent } from "@/lib/i18n/tool-content";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getToolPageContent("copy");
  return pageMetadata("/marketing-copy-generator", await getLocale(), content.name, content.intro);
}

export default async function CopyPage() {
  const content = await getToolPageContent("copy");
  return (
    <ToolPageShell
      toolName={content.name}
      toolHref="/marketing-copy-generator"
      intro={content.intro}
      costLabel={content.cost}
      howItWorks={content.how}
      faqs={content.faqs}
    >
      <CopyClient />
    </ToolPageShell>
  );
}
