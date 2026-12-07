"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useI18n } from "@/lib/i18n/provider";
import { ToolIcon } from "./tool-icon";
import { TOOL_GRADIENTS } from "./tool-showcase-cards";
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
  /** aspect ratio drives the masonry stagger */
  aspect: string;
}

const EXAMPLES: ExampleCard[] = [
  { titleKey: "Studio-clean product cutout", toolKey: "remove-bg", toolNameKey: "tools.remove-bg.name", toolHref: "/remove-background", icon: "scissors", category: "Images", aspect: "aspect-[4/5]" },
  { titleKey: "Amazon main image, auto-fixed", toolKey: "compliance", toolNameKey: "tools.compliance.nav", toolHref: "/ecommerce-image-compliance", icon: "shield-check", category: "Images", aspect: "aspect-square" },
  { titleKey: "LinkedIn headshot from 8 selfies", toolKey: "headshot", toolNameKey: "tools.headshot.nav", toolHref: "/ai-headshot", icon: "camera", category: "Images", aspect: "aspect-[3/4]" },
  { titleKey: "Essay: 92% → 11% AI-likelihood", toolKey: "detect", toolNameKey: "tools.detect.nav", toolHref: "/ai-content-detector", icon: "scan-search", category: "Writing", aspect: "aspect-[4/5]" },
  { titleKey: "Robotic blog post → human voice", toolKey: "humanize", toolNameKey: "tools.humanize.nav", toolHref: "/humanize-text", icon: "wand-sparkles", category: "Writing", aspect: "aspect-square" },
  { titleKey: "5 TikTok hooks in one shot", toolKey: "copy", toolNameKey: "tools.copy.nav", toolHref: "/marketing-copy-generator", icon: "megaphone", category: "Writing", aspect: "aspect-[3/4]" },
  { titleKey: "ATS score 38 → 87 for one JD", toolKey: "resume", toolNameKey: "tools.resume.nav", toolHref: "/resume-optimizer", icon: "file-user", category: "Career", aspect: "aspect-[4/5]" },
  { titleKey: "GDPR privacy policy in 2 minutes", toolKey: "policy", toolNameKey: "tools.policy.nav", toolHref: "/privacy-policy-generator", icon: "file-text", category: "Legal", aspect: "aspect-square" },
  { titleKey: "White-background listing set", toolKey: "compliance", toolNameKey: "tools.compliance.nav", toolHref: "/ecommerce-image-compliance", icon: "shield-check", category: "Images", aspect: "aspect-[3/4]" },
  { titleKey: "Corporate portrait pack ×8", toolKey: "headshot", toolNameKey: "tools.headshot.nav", toolHref: "/ai-headshot", icon: "camera", category: "Images", aspect: "aspect-square" },
  { titleKey: "Launch captions for Instagram", toolKey: "copy", toolNameKey: "tools.copy.nav", toolHref: "/marketing-copy-generator", icon: "megaphone", category: "Writing", aspect: "aspect-[4/5]" },
  { titleKey: "Resume rewrite, honest keywords", toolKey: "resume", toolNameKey: "tools.resume.nav", toolHref: "/resume-optimizer", icon: "file-user", category: "Career", aspect: "aspect-square" },
  { titleKey: "Marketplace-ready in one click", toolKey: "remove-bg", toolNameKey: "tools.remove-bg.nav", toolHref: "/remove-background", icon: "scissors", category: "Images", aspect: "aspect-[3/4]" },
  { titleKey: "SaaS terms with CCPA section", toolKey: "policy", toolNameKey: "tools.policy.nav", toolHref: "/privacy-policy-generator", icon: "file-text", category: "Legal", aspect: "aspect-[4/5]" },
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

      <div className="mt-6 columns-2 gap-3 md:columns-3 lg:columns-4 [&>*]:mb-3">
        {cards.map((card, i) => (
          <Link
            key={`${card.titleKey}-${i}`}
            href={card.toolHref}
            className="group relative block break-inside-avoid overflow-hidden rounded-2xl"
          >
            <div className={cn("absolute inset-0 bg-gradient-to-br opacity-85", TOOL_GRADIENTS[card.toolKey])} aria-hidden />
            <div className={cn("relative flex flex-col justify-between p-4", card.aspect)}>
              <ToolIcon name={card.icon} className="size-8 text-white/90 drop-shadow" />
              <div>
                <p className="text-sm font-semibold leading-snug text-white drop-shadow sm:text-base">
                  {examples[card.titleKey] ?? card.titleKey}
                </p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="rounded-full bg-black/30 px-2.5 py-0.5 text-[10px] font-medium text-white/90">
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
