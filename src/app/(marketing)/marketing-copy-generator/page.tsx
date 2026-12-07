import type { Metadata } from "next";
import { ToolPageShell } from "@/components/shared/tool-page-shell";
import { CopyClient } from "@/components/tools/copy-client";
import { getToolPageContent } from "@/lib/i18n/tool-content";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getToolPageContent("copy");
  return {
    title: content.name,
    description: content.intro,
    alternates: { canonical: "/marketing-copy-generator" },
  };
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
