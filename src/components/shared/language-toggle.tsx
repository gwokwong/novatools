"use client";

import { usePathname, useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import { useI18n } from "@/lib/i18n/provider";
import { LOCALE_COOKIE } from "@/lib/i18n/config";
import { PUBLIC_PATHS, localizedPath, unlocalizedPath } from "@/lib/i18n/routing";

function persistLocale(next: "en" | "zh") {
  window.document.cookie = `${LOCALE_COOKIE}=${next};path=/;max-age=31536000;samesite=lax`;
}

/** EN / 中文 switch: writes the locale cookie and re-renders server tree. */
export function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const { locale, t } = useI18n();

  function setLocale(next: "en" | "zh") {
    if (next === locale) return;
    persistLocale(next);
    if (PUBLIC_PATHS.includes(unlocalizedPath(pathname))) {
      router.push(localizedPath(pathname, next) + window.location.search + window.location.hash);
    }
    router.refresh();
  }

  if (compact) {
    return (
      <button
        onClick={() => setLocale(locale === "en" ? "zh" : "en")}
        aria-label={t("shell.language")}
        title="EN / 中文"
        className="flex size-10 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
      >
        <Languages className="size-4" />
        <span className="sr-only">EN / 中文</span>
      </button>
    );
  }
  return (
    <div
      role="group"
      aria-label={t("shell.language")}
      className="flex items-center gap-1 rounded-xl bg-secondary p-1"
    >
      <Languages className="ml-1.5 size-3.5 text-muted-foreground" />
      {(["en", "zh"] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLocale(l)}
          className={`rounded-lg px-2 py-1 text-xs font-medium transition-colors ${
            locale === l
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {l === "en" ? "EN" : "中文"}
        </button>
      ))}
    </div>
  );
}
