"use client";

import { Moon, Sun } from "lucide-react";

/**
 * Stateless theme toggle: the current theme lives on <html class="light">,
 * so the icon visibility is pure CSS — no hydration state needed.
 */
export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  function toggle() {
    const root = document.documentElement;
    const next = !root.classList.contains("light");
    root.classList.toggle("light", next);
    try {
      localStorage.setItem("nova-theme", next ? "light" : "dark");
    } catch {
      // ignore storage failures
    }
  }

  return (
    <button
      onClick={toggle}
      aria-label="Toggle theme"
      title="Toggle theme"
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
