import type { Metadata } from "next";
import { ToolPageShell } from "@/components/shared/tool-page-shell";
import { CopyClient } from "@/components/tools/copy-client";

export const metadata: Metadata = {
  title: "AI Marketing Copy Generator — Captions, Ads & Product Descriptions",
  description:
    "Generate ready-to-publish Instagram captions, TikTok hooks, ad headlines, product descriptions and hashtag sets in one shot. 5 variants per format.",
  alternates: { canonical: "/marketing-copy-generator" },
};

export default function CopyGeneratorPage() {
  return (
    <ToolPageShell
      toolName="Marketing Copy Generator"
      toolHref="/marketing-copy-generator"
      intro="Describe your product once and get five publish-ready variants for every format you need — Instagram captions, TikTok hooks, ad headlines, product descriptions and hashtags."
      costLabel="1 credit / run"
      howItWorks={[
        "Enter your product name, a short description and your target audience.",
        "Pick a tone: friendly, premium, playful, bold or minimal.",
        "Select the formats you need — Instagram, TikTok, ads, descriptions, hashtags.",
        "Get 5 distinct, ready-to-publish variants per format. Copy any variant with one click.",
      ]}
      faqs={[
        {
          q: "Is the copy ready to publish?",
          a: "Yes — the model is instructed to write final, publish-ready copy with no placeholders. Light edits are always welcome, of course.",
        },
        {
          q: "What does one credit buy?",
          a: "One run = 5 distinct variants for each format you selected (up to all 5 formats). That's up to 25 pieces of copy per credit.",
        },
        {
          q: "Can I use the copy commercially?",
          a: "Yes. Text you generate is yours to use in your marketing, listings and ads.",
        },
        {
          q: "How do I get the best results?",
          a: "Be specific in the product description: what it does, who it's for, price range, and what makes it different. Specificity in, specificity out.",
        },
      ]}
    >
      <CopyClient />
    </ToolPageShell>
  );
}
