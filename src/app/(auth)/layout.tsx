import { AppShell } from "@/components/shared/app-shell";
import type { Metadata } from "next";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell>
      <div className="relative">
        <div
          className="glow-blob absolute left-1/2 top-10 size-96 -translate-x-1/2 rounded-full bg-indigo-500/40"
          aria-hidden
        />
        <div className="relative">{children}</div>
      </div>
    </AppShell>
  );
}
