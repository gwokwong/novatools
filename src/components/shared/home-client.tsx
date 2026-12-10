"use client";

import { Coins, MousePointerClick, RefreshCcw, Wallet } from "lucide-react";
import { SIGNUP_BONUS_CREDITS } from "@/lib/pricing";
import { useI18n } from "@/lib/i18n/provider";
import { Hero } from "@/components/shared/hero";
import { ToolShowcaseCards } from "@/components/shared/tool-showcase-cards";
import { ExamplesMasonry } from "@/components/shared/examples-masonry";

export default function HomeClient() {
  const { t, dict } = useI18n();
  const stepIcons = [Wallet, MousePointerClick, RefreshCcw];
  const steps = dict.home.steps as { title: string; text: string }[];

  return (
    <>
      <Hero />
      <ToolShowcaseCards />
      <ExamplesMasonry />

      <section className="mx-auto max-w-6xl px-4 pb-24">
        <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-card p-8 sm:p-10">
          <div
            className="glow-blob absolute -right-20 -top-20 size-64 rounded-full bg-indigo-500/50"
            aria-hidden
          />
          <div className="relative grid gap-8 md:grid-cols-3">
            {steps.map((step, i) => {
              const Icon = stepIcons[i];
              return (
                <div key={step.title} className="flex gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/25 to-fuchsia-500/25 text-primary">
                    <Icon className="size-5" />
                  </span>
                  <div>
                    <p className="font-semibold">
                      <span className="mr-1.5 text-muted-foreground">{i + 1}.</span>
                      {step.title}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {step.text.replace("{credits}", String(SIGNUP_BONUS_CREDITS))}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="relative mt-8 flex items-center gap-2 text-sm text-muted-foreground">
            <Coins className="size-4 text-amber-400" />
            {t("home.bottomLine")}
          </p>
        </div>
      </section>
    </>
  );
}
