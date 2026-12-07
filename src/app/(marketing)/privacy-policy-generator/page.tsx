import type { Metadata } from "next";
import { ToolPageShell } from "@/components/shared/tool-page-shell";
import { PolicyClient } from "@/components/tools/policy-client";
import { getToolPageContent } from "@/lib/i18n/tool-content";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getToolPageContent("policy");
  return {
    title: content.name,
    description: content.intro,
    alternates: { canonical: "/privacy-policy-generator" },
  };
}

export default async function PolicyPage() {
  const content = await getToolPageContent("policy");
  return (
    <ToolPageShell
      toolName={content.name}
      toolHref="/privacy-policy-generator"
      intro={content.intro}
      costLabel={content.cost}
      howItWorks={content.how}
      faqs={content.faqs}
    >
      <PolicyClient />
    </ToolPageShell>
  );
}
