"use client";

import Link from "@/components/shared/localized-link";
import { useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useI18n } from "@/lib/i18n/provider";
import { ToolPreview } from "./tool-preview";
import { TOOL_GRADIENTS } from "@/lib/tool-design";
import { cn } from "@/lib/utils";

type Category = "All" | "Images" | "Writing" | "Career" | "Legal";

interface ExampleCard {
  /** dictionary key under home.examples */
  titleKey: string;
  toolKey: string;
  toolNameKey: string;
  toolHref: string;
  icon: string;
  category: Exclude<Category, "All">;
}

const EXAMPLES: ExampleCard[] = [
  { titleKey: "Studio-clean product cutout", toolKey: "remove-bg", toolNameKey: "tools.remove-bg.name", toolHref: "/remove-background", icon: "scissors", category: "Images" },
  { titleKey: "Amazon main image, auto-fixed", toolKey: "compliance", toolNameKey: "tools.compliance.nav", toolHref: "/ecommerce-image-compliance", icon: "shield-check", category: "Images" },
  { titleKey: "LinkedIn headshot from 8 selfies", toolKey: "headshot", toolNameKey: "tools.headshot.nav", toolHref: "/ai-headshot", icon: "camera", category: "Images" },
  { titleKey: "Essay: 92% → 11% AI-likelihood", toolKey: "detect", toolNameKey: "tools.detect.nav", toolHref: "/ai-content-detector", icon: "scan-search", category: "Writing" },
  { titleKey: "Robotic blog post → human voice", toolKey: "humanize", toolNameKey: "tools.humanize.nav", toolHref: "/humanize-text", icon: "wand-sparkles", category: "Writing" },
  { titleKey: "5 TikTok hooks in one shot", toolKey: "copy", toolNameKey: "tools.copy.nav", toolHref: "/marketing-copy-generator", icon: "megaphone", category: "Writing" },
  { titleKey: "ATS score 38 → 87 for one JD", toolKey: "resume", toolNameKey: "tools.resume.nav", toolHref: "/resume-optimizer", icon: "file-user", category: "Career" },
  { titleKey: "GDPR privacy policy in 2 minutes", toolKey: "policy", toolNameKey: "tools.policy.nav", toolHref: "/privacy-policy-generator", icon: "file-text", category: "Legal" },
  { titleKey: "White-background listing set", toolKey: "compliance", toolNameKey: "tools.compliance.nav", toolHref: "/ecommerce-image-compliance", icon: "shield-check", category: "Images" },
  { titleKey: "Corporate portrait pack ×8", toolKey: "headshot", toolNameKey: "tools.headshot.nav", toolHref: "/ai-headshot", icon: "camera", category: "Images" },
  { titleKey: "Launch captions for Instagram", toolKey: "copy", toolNameKey: "tools.copy.nav", toolHref: "/marketing-copy-generator", icon: "megaphone", category: "Writing" },
  { titleKey: "Resume rewrite, honest keywords", toolKey: "resume", toolNameKey: "tools.resume.nav", toolHref: "/resume-optimizer", icon: "file-user", category: "Career" },
  { titleKey: "Marketplace-ready in one click", toolKey: "remove-bg", toolNameKey: "tools.remove-bg.nav", toolHref: "/remove-background", icon: "scissors", category: "Images" },
  { titleKey: "SaaS terms with CCPA section", toolKey: "policy", toolNameKey: "tools.policy.nav", toolHref: "/privacy-policy-generator", icon: "file-text", category: "Legal" },
];

const CATEGORIES: Category[] = ["All", "Images", "Writing", "Career", "Legal"];

export function ExamplesMasonry() {
  const { t, dict } = useI18n();
  const [category, setCategory] = useState<Category>("All");
  const cards = useMemo(
    () =>
      category === "All"
        ? EXAMPLES
        : EXAMPLES.filter((e) => e.category === category),
    [category],
  );

  // localized example titles: home.examples.<titleKey>
  const examples = (dict.home as unknown as Record<string, Record<string, string>>).examples ?? {};

  return (
    <section className="mx-auto max-w-6xl px-4 pb-20">
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">
        {t("home.madeWith")}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            aria-pressed={category === c}
            onClick={() => setCategory(c)}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              category === c
                ? "bg-primary text-primary-foreground"
                : "border border-border text-muted-foreground hover:border-primary/50 hover:text-foreground",
            )}
          >
            {t(`home.categories.${c}`)}
          </button>
        ))}
      </div>

      <div className="mt-6 grid auto-rows-fr grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {cards.map((card, i) => (
          <Link
            key={`${card.titleKey}-${i}`}
            href={card.toolHref}
            className="group relative block overflow-hidden rounded-2xl"
          >
            <div className={cn("absolute inset-0 bg-gradient-to-br opacity-85", TOOL_GRADIENTS[card.toolKey])} aria-hidden />
            <div className="relative flex h-full flex-col justify-between gap-4 p-4">
              <ToolPreview toolKey={card.toolKey} icon={card.icon} />
              <div>
                <p className="text-base font-semibold leading-snug text-white drop-shadow sm:text-lg">
                  {examples[card.titleKey] ?? card.titleKey}
                </p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="rounded-full bg-black/30 px-2.5 py-1 text-xs font-medium text-white/90">
                    {t(card.toolNameKey)}
                  </span>
                  <ArrowUpRight className="size-4 text-white/80 opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
