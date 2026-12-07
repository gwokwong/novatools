"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { ToolIcon } from "./tool-icon";
import { TOOL_GRADIENTS } from "./tool-showcase-cards";
import { cn } from "@/lib/utils";

type Category = "All" | "Images" | "Writing" | "Career" | "Legal";

interface ExampleCard {
  title: string;
  toolKey: string;
  toolName: string;
  toolHref: string;
  icon: string;
  category: Exclude<Category, "All">;
  /** aspect ratio drives the masonry stagger */
  aspect: string;
}

const EXAMPLES: ExampleCard[] = [
  { title: "Studio-clean product cutout", toolKey: "remove-bg", toolName: "Background Remover", toolHref: "/remove-background", icon: "scissors", category: "Images", aspect: "aspect-[4/5]" },
  { title: "Amazon main image, auto-fixed", toolKey: "compliance", toolName: "Image Checker", toolHref: "/ecommerce-image-compliance", icon: "shield-check", category: "Images", aspect: "aspect-square" },
  { title: "LinkedIn headshot from 8 selfies", toolKey: "headshot", toolName: "AI Headshot", toolHref: "/ai-headshot", icon: "camera", category: "Images", aspect: "aspect-[3/4]" },
  { title: "Essay: 92% → 11% AI-likelihood", toolKey: "detect", toolName: "AI Detector", toolHref: "/ai-content-detector", icon: "scan-search", category: "Writing", aspect: "aspect-[4/5]" },
  { title: "Robotic blog post → human voice", toolKey: "humanize", toolName: "AI Humanizer", toolHref: "/humanize-text", icon: "wand-sparkles", category: "Writing", aspect: "aspect-square" },
  { title: "5 TikTok hooks in one shot", toolKey: "copy", toolName: "Copy Generator", toolHref: "/marketing-copy-generator", icon: "megaphone", category: "Writing", aspect: "aspect-[3/4]" },
  { title: "ATS score 38 → 87 for one JD", toolKey: "resume", toolName: "Resume Optimizer", toolHref: "/resume-optimizer", icon: "file-user", category: "Career", aspect: "aspect-[4/5]" },
  { title: "GDPR privacy policy in 2 minutes", toolKey: "policy", toolName: "Policy Generator", toolHref: "/privacy-policy-generator", icon: "file-text", category: "Legal", aspect: "aspect-square" },
  { title: "White-background listing set", toolKey: "compliance", toolName: "Image Checker", toolHref: "/ecommerce-image-compliance", icon: "shield-check", category: "Images", aspect: "aspect-[3/4]" },
  { title: "Corporate portrait pack ×8", toolKey: "headshot", toolName: "AI Headshot", toolHref: "/ai-headshot", icon: "camera", category: "Images", aspect: "aspect-square" },
  { title: "Launch captions for Instagram", toolKey: "copy", toolName: "Copy Generator", toolHref: "/marketing-copy-generator", icon: "megaphone", category: "Writing", aspect: "aspect-[4/5]" },
  { title: "Resume rewrite, honest keywords", toolKey: "resume", toolName: "Resume Optimizer", toolHref: "/resume-optimizer", icon: "file-user", category: "Career", aspect: "aspect-square" },
  { title: "Marketplace-ready in one click", toolKey: "remove-bg", toolName: "Background Remover", toolHref: "/remove-background", icon: "scissors", category: "Images", aspect: "aspect-[3/4]" },
  { title: "SaaS terms with CCPA section", toolKey: "policy", toolName: "Policy Generator", toolHref: "/privacy-policy-generator", icon: "file-text", category: "Legal", aspect: "aspect-[4/5]" },
];

const CATEGORIES: Category[] = ["All", "Images", "Writing", "Career", "Legal"];

export function ExamplesMasonry() {
  const [category, setCategory] = useState<Category>("All");
  const cards = useMemo(
    () =>
      category === "All"
        ? EXAMPLES
        : EXAMPLES.filter((e) => e.category === category),
    [category],
  );

  return (
    <section className="mx-auto max-w-6xl px-4 pb-20">
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">
        Made with NovaTools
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
            {c}
          </button>
        ))}
      </div>

      <div className="mt-6 columns-2 gap-3 md:columns-3 lg:columns-4 [&>*]:mb-3">
        {cards.map((card, i) => (
          <Link
            key={`${card.title}-${i}`}
            href={card.toolHref}
            className="group relative block break-inside-avoid overflow-hidden rounded-2xl"
          >
            <div className={cn("absolute inset-0 bg-gradient-to-br opacity-85", TOOL_GRADIENTS[card.toolKey])} aria-hidden />
            <div className={cn("relative flex flex-col justify-between p-4", card.aspect)}>
              <ToolIcon name={card.icon} className="size-8 text-white/90 drop-shadow" />
              <div>
                <p className="text-sm font-semibold leading-snug text-white drop-shadow sm:text-base">
                  {card.title}
                </p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="rounded-full bg-black/30 px-2.5 py-0.5 text-[10px] font-medium text-white/90">
                    {card.toolName}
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
