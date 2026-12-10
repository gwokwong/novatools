"use client";

import { Moon, Sun } from "lucide-react";
import { useI18n } from "@/lib/i18n/provider";
import { LIGHT_CLASS, saveTheme } from "@/lib/theme";

/**
 * Theme toggle. The current theme lives on <html class="light"> (see
 * lib/theme), so the icon visibility is pure CSS and no React state is needed.
 */
export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();

  function toggle() {
    saveTheme(!document.documentElement.classList.contains(LIGHT_CLASS));
  }

  return (
    <button
      onClick={toggle}
      aria-label={t("shell.toggleTheme")}
      title={t("shell.toggleTheme")}
      className={
        compact
          ? "flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          : "flex size-10 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
      }
    >
      <Sun className="size-4 [.light_&]:hidden" />
      <Moon className="hidden size-4 [.light_&]:block" />
    </button>
  );
}
