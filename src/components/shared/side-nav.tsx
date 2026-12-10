"use client";

import Link from "@/components/shared/localized-link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import {
  Coins,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Sparkles,
  X,
} from "lucide-react";
import { site, tools } from "@/lib/site";
import { useI18n } from "@/lib/i18n/provider";
import { ToolArt } from "./tool-art";
import { ThemeToggle } from "./theme-toggle";
import { LanguageToggle } from "./language-toggle";
import styles from "./side-nav.module.css";
import { apiErrorMessage } from "@/lib/client-api";
import { unlocalizedPath } from "@/lib/i18n/routing";

interface SideNavProps {
  email: string | null;
  /** null when the balance could not be read; shown as a dash, never as 0. */
  credits: number | null;
}

function NavLink({
  href,
  label,
  icon,
  active,
  onNavigate,
  withText = false,
}: {
  href: string;
  label: string;
  icon: React.ReactNode;
  active: boolean;
  onNavigate?: () => void;
  withText?: boolean;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      title={label}
      aria-current={active ? "page" : undefined}
      className={`${styles.navLink} ${withText ? styles.drawerLink : styles.railLink}`}
    >
      <span className={styles.navIcon}>{icon}</span>
      <span className={withText ? "" : styles.railLabel}>{label}</span>
    </Link>
  );
}

export function SideNav({ email, credits }: SideNavProps) {
  const pathname = unlocalizedPath(usePathname());
  const router = useRouter();
  const { t } = useI18n();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const balance = credits === null ? "—" : credits.toLocaleString("en-US");

  const navItems = [
    ...(email
      ? [
          {
            href: "/dashboard",
            label: t("common.dashboard"),
            icon: <LayoutDashboard className="size-7" />,
            active: pathname.startsWith("/dashboard"),
          },
        ]
      : []),
    ...tools.map((tool) => ({
      href: tool.href,
      label: t(`tools.${tool.key}.nav`),
      icon: <ToolArt name={tool.icon} className={styles.toolIcon} />,
      active: pathname === tool.href,
    })),
  ];

  async function logout() {
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok && response.status !== 401) {
        toast.error(await apiErrorMessage(response, t("toasts.networkError")));
        return;
      }
      setDrawerOpen(false);
      router.push("/");
      router.refresh();
    } catch {
      toast.error(t("toasts.networkError"));
    }
  }

  /* ------- desktop rail ------- */
  const rail = (
    <aside className={`${styles.rail} fixed inset-y-0 left-0 z-40 hidden w-[74px] flex-col items-center overflow-hidden border-r md:flex`}>
      <Link href="/" className="mt-4 mb-2 shrink-0" title={site.name}>
        <span className={`${styles.brandMark} flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-cyan-400`}>
          <Sparkles className="size-5 text-white" />
        </span>
      </Link>

      {/* Only the tool list scrolls. On viewports shorter than the rail the
          language and theme controls below must stay reachable, not be pushed
          off-screen with no visible scrollbar to hint at them. */}
      <nav aria-label={t("shell.openMenu")} className="mt-4 flex min-h-0 w-full flex-1 flex-col items-center gap-1 overflow-y-auto px-1.5 pb-1.5 [scrollbar-width:none]">
        {navItems.map((item) => (
          <NavLink key={item.href} {...item} />
        ))}
      </nav>

      <div className="flex w-full shrink-0 flex-col items-center gap-1 px-1.5 pb-4">
        {email ? (
          <Link
            href="/billing"
            title={
              credits === null
                ? t("common.buyCredits")
                : t("shell.topUp", { credits: balance })
            }
            className="flex w-full flex-col items-center gap-0.5 rounded-xl py-2 text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground"
          >
            <Coins className="size-4 text-amber-400" />
            <span className="text-xs font-semibold leading-4">{balance}</span>
          </Link>
        ) : (
          <Link
            href="/login"
            title={t("shell.login")}
            className="flex w-full flex-col items-center gap-0.5 rounded-xl py-2 text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground"
          >
            <LogIn className="size-4" />
            <span className="text-xs leading-4">{t("shell.login")}</span>
          </Link>
        )}
        <LanguageToggle compact />
        <ThemeToggle />
        {email && (
          <button
            onClick={logout}
            aria-label={t("shell.logout")}
            title={t("shell.logout")}
            className="flex size-10 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <LogOut className="size-4" />
          </button>
        )}
      </div>
    </aside>
  );

  /* ------- mobile top bar + drawer ------- */
  const mobileBar = (
    <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-border/60 bg-background/85 px-4 backdrop-blur md:hidden">
      <Link href="/" className="flex items-center gap-2 font-bold">
        <span className={`${styles.brandMark} flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-cyan-400`}>
          <Sparkles className="size-4 text-white" />
        </span>
        {site.name}
      </Link>
      <div className="flex items-center gap-1">
        {email && (
          <Link
            href="/billing"
            className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-semibold text-muted-foreground"
          >
            <Coins className="size-4 text-amber-400" />
            {balance}
          </Link>
        )}
        <ThemeToggle compact />
        <button
          aria-label={t("shell.openMenu")}
          onClick={() => setDrawerOpen(true)}
          className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent"
        >
          <Menu className="size-5" />
        </button>
      </div>
    </header>
  );

  const drawer = drawerOpen && (
    <div className="fixed inset-0 z-50 md:hidden">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => setDrawerOpen(false)}
      />
      <div className="absolute inset-y-0 left-0 flex w-64 flex-col border-r border-border bg-background p-4">
        <div className="mb-6 flex shrink-0 items-center justify-between">
          <span className="flex items-center gap-2 font-bold">
            <span className={`${styles.brandMark} flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-cyan-400`}>
              <Sparkles className="size-4 text-white" />
            </span>
            {site.name}
          </span>
          <button
            aria-label={t("shell.closeMenu")}
            onClick={() => setDrawerOpen(false)}
            className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent"
          >
            <X className="size-5" />
          </button>
        </div>
        <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink key={item.href} {...item} withText onNavigate={() => setDrawerOpen(false)} />
          ))}
        </nav>
        <div className="mt-4 shrink-0 border-t border-border pt-3">
          {email ? (
            <div className="flex items-center justify-between">
              <Link
                href="/billing"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-accent"
              >
                <Coins className="size-4 text-amber-400" />
                {balance} {t("shell.creditsSuffix")}
              </Link>
              <button
                onClick={logout}
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-destructive hover:bg-accent"
              >
                <LogOut className="size-4" /> {t("shell.logout")}
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              onClick={() => setDrawerOpen(false)}
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-accent"
            >
              <LogIn className="size-4" /> {t("shell.loginSignup")}
            </Link>
          )}
          <div className="mt-3 flex items-center justify-between px-3 text-xs text-muted-foreground">
            <LanguageToggle />
            <ThemeToggle compact />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {rail}
      {mobileBar}
      {drawer}
    </>
  );
}
