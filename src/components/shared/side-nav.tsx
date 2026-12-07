"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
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
import { ToolIcon } from "./tool-icon";
import { ThemeToggle } from "./theme-toggle";
import { LanguageToggle } from "./language-toggle";

interface SideNavProps {
  email: string | null;
  credits: number;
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
      className={
        withText
          ? `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
              active
                ? "bg-accent text-accent-foreground font-medium"
                : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
            }`
          : `group flex w-full flex-col items-center gap-1 rounded-xl py-2 transition-colors ${
              active
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
            }`
      }
    >
      <span
        className={
          withText
            ? ""
            : `flex size-8 items-center justify-center rounded-lg transition-colors ${
                active
                  ? "bg-primary text-primary-foreground"
                  : "group-hover:text-foreground"
              }`
        }
      >
        {icon}
      </span>
      <span className={withText ? "" : "text-[10px] leading-none"}>{label}</span>
    </Link>
  );
}

export function SideNav({ email, credits }: SideNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useI18n();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems = [
    ...(email
      ? [
          {
            href: "/dashboard",
            label: t("common.dashboard"),
            icon: <LayoutDashboard className="size-4" />,
            active: pathname.startsWith("/dashboard"),
          },
        ]
      : []),
    ...tools.map((tool) => ({
      href: tool.href,
      label: t(`tools.${tool.key}.nav`),
      icon: <ToolIcon name={tool.icon} className="size-4" />,
      active: pathname === tool.href,
    })),
  ];

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setDrawerOpen(false);
    router.push("/");
    router.refresh();
  }

  /* ------- desktop rail ------- */
  const rail = (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[76px] flex-col items-center border-r border-border/60 bg-background/80 backdrop-blur md:flex">
      <Link href="/" className="mt-4 mb-2" title={site.name}>
        <span className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-cyan-400 shadow-lg shadow-fuchsia-500/25">
          <Sparkles className="size-5 text-white" />
        </span>
      </Link>

      <nav className="mt-4 flex w-full flex-1 flex-col items-center gap-1 px-1.5">
        {navItems.map((item) => (
          <NavLink key={item.href} {...item} />
        ))}
      </nav>

      <div className="flex w-full flex-col items-center gap-1 px-1.5 pb-4">
        {email ? (
          <Link
            href="/billing"
            title={t("shell.topUp", { credits: credits.toLocaleString("en-US") })}
            className="flex w-full flex-col items-center gap-0.5 rounded-xl py-2 text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground"
          >
            <Coins className="size-4 text-amber-400" />
            <span className="text-[10px] font-semibold leading-none">
              {credits.toLocaleString("en-US")}
            </span>
          </Link>
        ) : (
          <Link
            href="/login"
            title={t("shell.login")}
            className="flex w-full flex-col items-center gap-0.5 rounded-xl py-2 text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground"
          >
            <LogIn className="size-4" />
            <span className="text-[10px] leading-none">{t("shell.login")}</span>
          </Link>
        )}
        <LanguageToggle compact />
        <ThemeToggle />
      </div>
    </aside>
  );

  /* ------- mobile top bar + drawer ------- */
  const mobileBar = (
    <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-border/60 bg-background/85 px-4 backdrop-blur md:hidden">
      <Link href="/" className="flex items-center gap-2 font-bold">
        <span className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-cyan-400">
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
            {credits.toLocaleString("en-US")}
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
        <div className="mb-6 flex items-center justify-between">
          <span className="flex items-center gap-2 font-bold">
            <span className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-cyan-400">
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
        <nav className="flex flex-1 flex-col gap-1">
          {navItems.map((item) => (
            <NavLink key={item.href} {...item} withText onNavigate={() => setDrawerOpen(false)} />
          ))}
        </nav>
        <div className="mt-4 border-t border-border pt-3">
          {email ? (
            <div className="flex items-center justify-between">
              <Link
                href="/billing"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-accent"
              >
                <Coins className="size-4 text-amber-400" />
                {credits.toLocaleString("en-US")} {t("shell.creditsSuffix")}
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
