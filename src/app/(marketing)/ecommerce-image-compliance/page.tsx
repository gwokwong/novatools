import type { Metadata } from "next";
import { ToolPageShell } from "@/components/shared/tool-page-shell";
import { ComplianceClient } from "@/components/tools/compliance-client";

export const metadata: Metadata = {
  title: "Marketplace Image Compliance Checker — Amazon, eBay, Etsy, Shopify",
  description:
    "Check your product photos against Amazon, eBay, Etsy and Shopify listing rules. Get a compliance score, fix white-background and sizing issues in one click.",
  alternates: { canonical: "/ecommerce-image-compliance" },
};

export default function CompliancePage() {
  return (
    <ToolPageShell
      toolName="Marketplace Image Compliance Checker"
      toolHref="/ecommerce-image-compliance"
      intro="Rejected listings cost sales. Audit your product images against marketplace rules before you upload — then auto-fix background and sizing issues in one click."
      costLabel="1 credit / check, 1 credit / fix"
      howItWorks={[
        "Pick your marketplace (Amazon, eBay, Etsy or Shopify).",
        "Upload the product photo you plan to use as the main listing image.",
        "Get a 0-100 compliance score with every rule violation explained in plain English.",
        "Optionally auto-fix: cut out the product, place it on a pure white background at the marketplace's recommended size and fill ratio.",
      ]}
      faqs={[
        {
          q: "Which marketplace rules does it check?",
          a: "Main-image requirements for Amazon, eBay, Etsy and Shopify: white background, resolution minimums, fill ratio, watermarks/text, props, and framing.",
        },
        {
          q: "Can it really fix my image automatically?",
          a: "The auto-fix cuts your product out, places it on a pure white background, and resizes it to the marketplace's recommended canvas — the most common cause of rejected listings.",
        },
        {
          q: "Does the audit replace marketplace approval?",
          a: "No. It's a pre-flight check that catches the most common issues. Marketplaces may still apply their own review.",
        },
        {
          q: "How is it billed?",
          a: "1 credit per compliance check and 1 credit per auto-fix. Only pay for what you use.",
        },
      ]}
    >
      <ComplianceClient />
    </ToolPageShell>
  );
}
