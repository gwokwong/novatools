import type { Metadata } from "next";
import { ToolPageShell } from "@/components/shared/tool-page-shell";
import { ComplianceClient } from "@/components/tools/compliance-client";
import { getToolPageContent } from "@/lib/i18n/tool-content";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getToolPageContent("compliance");
  return {
    title: content.name,
    description: content.intro,
    alternates: { canonical: "/ecommerce-image-compliance" },
  };
}

export default async function CompliancePage() {
  const content = await getToolPageContent("compliance");
  return (
    <ToolPageShell
      toolName={content.name}
      toolHref="/ecommerce-image-compliance"
      intro={content.intro}
      costLabel={content.cost}
      howItWorks={content.how}
      faqs={content.faqs}
    >
      <ComplianceClient />
    </ToolPageShell>
  );
}
