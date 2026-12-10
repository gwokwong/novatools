"use client";

import Link from "@/components/shared/localized-link";
import { Coins, Sparkles } from "lucide-react";
import { ToolArt } from "./tool-art";
import { SIGNUP_BONUS_CREDITS } from "@/lib/pricing";
import { useI18n } from "@/lib/i18n/provider";
import styles from "./hero.module.css";

export function Hero() {
  const { t } = useI18n();
  return (
    <section className={`${styles.hero} relative overflow-hidden`}>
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

      <div className="pointer-events-none absolute inset-0 hidden xl:block" aria-hidden>
        <ToolArt name="scissors" className="absolute left-[5%] top-[20%] size-28 -rotate-12 opacity-85" />
        <ToolArt name="camera" className="absolute right-[5%] top-[14%] size-32 rotate-12 opacity-85" />
        <ToolArt name="file-user" className="absolute bottom-[8%] left-[9%] size-24 rotate-6 opacity-70" />
        <ToolArt name="megaphone" className="absolute bottom-[10%] right-[9%] size-24 -rotate-12 opacity-70" />
      </div>
      <div className="relative mx-auto flex min-h-[540px] max-w-6xl flex-col items-center justify-center px-6 py-20 sm:py-24 text-center">
        <p className={`${styles.badge} mb-5 flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm backdrop-blur`}>
          <Coins className="size-3.5" />
          {t("home.badge", { credits: SIGNUP_BONUS_CREDITS })}
        </p>
        <h1 className={`${styles.title} max-w-4xl`}>
          {t("home.title1")}
          <br />
          <span className="text-gradient">{t("home.title2")}</span>
        </h1>
        <p className={`${styles.subtitle} mt-6 max-w-2xl text-base sm:text-lg`}>
          {t("home.subtitle")}
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="#tools"
            className={styles.workbenchButton}
          >
            <span className={styles.shimmerContainer} aria-hidden>
              <span className={styles.shimmerSlide}>
                <span className={styles.shimmerSpin} />
              </span>
            </span>
            <span className={styles.buttonLabel}>{t("home.ctaPrimary")}</span>
            <span className={styles.buttonHighlight} aria-hidden />
            <span className={styles.buttonInner} aria-hidden />
          </Link>
          <Link
            href="/pricing"
            className={`${styles.secondaryButton} inline-flex h-[58px] items-center gap-2 rounded-full border px-8 text-base font-medium backdrop-blur transition-colors`}
          >
            <Sparkles className="size-4" /> {t("home.ctaSecondary")}
          </Link>
        </div>
      </div>
    </section>
  );
}
