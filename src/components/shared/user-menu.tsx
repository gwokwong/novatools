"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronDown, Coins, LayoutDashboard, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

export function UserMenu({ email, credits }: { email: string; credits: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <div className="relative">
      <Button variant="ghost" size="sm" onClick={() => setOpen(!open)} className="gap-2">
        <Coins className="size-4 text-amber-500" />
        <span className="font-semibold">{credits.toLocaleString("en-US")}</span>
        <ChevronDown className="size-3.5 opacity-60" />
      </Button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-50 mt-2 w-56 rounded-lg border bg-popover p-2 shadow-lg">
            <div className="border-b px-2 pb-2 pt-1">
              <p className="truncate text-sm font-medium">{email}</p>
              <p className="text-xs text-muted-foreground">
                {credits.toLocaleString("en-US")} credits available
              </p>
            </div>
            <Link
              href="/dashboard"
              onClick={() => setOpen(false)}
              className="mt-1 flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent"
            >
              <LayoutDashboard className="size-4" /> Dashboard
            </Link>
            <Link
              href="/pricing"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent"
            >
              <Coins className="size-4" /> Buy credits
            </Link>
            <button
              onClick={logout}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-destructive hover:bg-accent"
            >
              <LogOut className="size-4" /> Sign out
            </button>
          </div>
        </>
      )}
    </div>
  );
}
