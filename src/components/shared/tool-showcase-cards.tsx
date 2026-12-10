"use client";

import Link from "@/components/shared/localized-link";
import { ArrowUpRight } from "lucide-react";
import { TOOL_COSTS } from "@/lib/pricing";
import { tools } from "@/lib/site";
import { useI18n } from "@/lib/i18n/provider";
import { ToolArt } from "./tool-art";
import { TOOL_GRADIENTS } from "@/lib/tool-design";
import { cn } from "@/lib/utils";

/** Per-tool gradient identity, ref: colorful feature cards on xiaowenan. */

export function costLabel(
  t: (p: string, v?: Record<string, string | number>) => string,
  toolKey: string,
): string {
  const cost = TOOL_COSTS[toolKey as keyof typeof TOOL_COSTS];
  const unit = ["detect", "humanize"].includes(toolKey)
    ? ` ${t("common.per1kWords")}`
    : "";
  return `${cost} ${t(cost > 1 ? "common.credits" : "common.credit")}${unit}`;
}

export function ToolShowcaseCards() {
  const { t } = useI18n();
  return (
    <section id="tools" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-14 sm:px-8">
      <div className="mb-8">
        <h2 className="text-[28px] font-[850] leading-[1.2]">{t("home.pickTitle")}</h2>
        <p className="mt-3 text-base text-muted-foreground">{t("home.pickSubtitle")}</p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tools.map((tool) => (
          <Link
            key={tool.key}
            href={tool.href}
            className="group relative flex min-h-64 flex-col justify-end overflow-hidden rounded-2xl border border-white/10 p-5 shadow-sm transition-transform hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            <div
              className={cn(
                "absolute inset-0 bg-gradient-to-br opacity-90 transition-opacity group-hover:opacity-100",
                TOOL_GRADIENTS[tool.key],
              )}
              aria-hidden
            />
            <div
              className="absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_0%,rgba(255,255,255,0.35),transparent)]"
              aria-hidden
            />
            <ToolArt
              name={tool.icon}
              className="absolute right-3 top-3 size-28 drop-shadow-lg transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-linear-to-t from-black/65 via-black/15 to-transparent" aria-hidden />
            <div className="relative">
              <p className="pr-6 text-lg font-semibold leading-snug text-white sm:text-xl">
                {t(`tools.${tool.key}.name`)}
              </p>
              <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-white/85">{t(`tools.${tool.key}.intro`)}</p>
              <p className="mt-4 inline-block rounded-full bg-white/15 px-3 py-1.5 text-sm font-medium text-white/90">
                {costLabel(t, tool.key)}
              </p>
            </div>
            <span
              className="absolute bottom-5 right-5 flex size-8 items-center justify-center rounded-full bg-white/90 text-zinc-900 opacity-0 shadow transition-opacity group-hover:opacity-100"
              aria-hidden
            >
              <ArrowUpRight className="size-4" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
