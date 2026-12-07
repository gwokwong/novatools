"use client";

import Link from "next/link";
import { ArrowRight, Coins, Sparkles } from "lucide-react";
import { SIGNUP_BONUS_CREDITS } from "@/lib/pricing";
import { useI18n } from "@/lib/i18n/provider";

export function Hero() {
  const { t } = useI18n();
  return (
    <section className="relative overflow-hidden">
      {/* fluid-art backdrop */}
      <div className="bg-hero-art absolute inset-0" aria-hidden />
      <div
        className="glow-blob absolute left-[10%] top-[15%] size-72 rounded-full bg-indigo-500/60"
        aria-hidden
      />
      <div
        className="glow-blob absolute right-[8%] top-[30%] size-80 rounded-full bg-fuchsia-500/40"
        aria-hidden
      />

      <div className="relative mx-auto flex min-h-[82vh] max-w-5xl flex-col items-center justify-center px-4 py-24 text-center">
        <p className="mb-5 flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-sm text-white/85 backdrop-blur">
          <Coins className="size-3.5 text-amber-300" />
          {t("home.badge", { credits: SIGNUP_BONUS_CREDITS })}
        </p>
        <h1 className="max-w-4xl text-4xl font-bold leading-tight tracking-tight text-white sm:text-6xl">
          {t("home.title1")}
          <br />
          <span className="text-gradient">{t("home.title2")}</span>
        </h1>
        <p className="mt-6 max-w-2xl text-base text-white/70 sm:text-lg">
          {t("home.subtitle")}
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/signup"
            className="group inline-flex h-12 items-center gap-2 rounded-full bg-white px-8 text-base font-semibold text-zinc-900 shadow-xl shadow-black/30 transition-transform hover:scale-[1.03]"
          >
            {t("home.ctaPrimary")}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            href="/pricing"
            className="inline-flex h-12 items-center gap-2 rounded-full border border-white/25 px-8 text-base font-medium text-white/90 backdrop-blur transition-colors hover:bg-white/10"
          >
            <Sparkles className="size-4" /> {t("home.ctaSecondary")}
          </Link>
        </div>
      </div>
    </section>
  );
}
