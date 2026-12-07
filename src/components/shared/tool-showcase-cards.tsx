"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { TOOL_COSTS } from "@/lib/pricing";
import { tools } from "@/lib/site";
import { useI18n } from "@/lib/i18n/provider";
import { ToolIcon } from "./tool-icon";
import { cn } from "@/lib/utils";

/** Per-tool gradient identity, ref: colorful feature cards on xiaowenan. */
export const TOOL_GRADIENTS: Record<string, string> = {
  "remove-bg": "from-cyan-400 via-sky-500 to-indigo-600",
  compliance: "from-emerald-400 via-teal-500 to-cyan-600",
  headshot: "from-amber-400 via-orange-500 to-rose-500",
  detect: "from-violet-400 via-purple-500 to-fuchsia-600",
  humanize: "from-blue-400 via-indigo-500 to-violet-600",
  copy: "from-orange-400 via-red-500 to-pink-600",
  resume: "from-lime-400 via-emerald-500 to-teal-600",
  policy: "from-indigo-400 via-blue-500 to-sky-600",
};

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
    <section className="mx-auto max-w-6xl px-4 py-16">
      <div className="mb-8 text-center">
        <h2 className="text-2xl font-bold sm:text-3xl">{t("home.pickTitle")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t("home.pickSubtitle")}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {tools.map((tool) => (
          <Link
            key={tool.key}
            href={tool.href}
            className="group relative flex aspect-[4/5] flex-col overflow-hidden rounded-2xl p-3 transition-transform hover:-translate-y-1"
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
            <ToolIcon
              name={tool.icon}
              className="relative size-7 text-white drop-shadow"
            />
            <div className="relative mt-auto">
              <p className="text-sm font-semibold leading-tight text-white drop-shadow">
                {t(`tools.${tool.key}.name`)}
              </p>
              <p className="mt-1 inline-block rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-medium text-white/90">
                {costLabel(t, tool.key)}
              </p>
            </div>
            <span
              className="absolute bottom-3 right-3 flex size-7 items-center justify-center rounded-full bg-white/90 text-zinc-900 opacity-0 shadow transition-opacity group-hover:opacity-100"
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
