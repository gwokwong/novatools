import type { Metadata } from "next";
import Link from "@/components/shared/localized-link";
import { AppShell } from "@/components/shared/app-shell";
import { Button } from "@/components/ui/button";
import { getLocale, translator } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Page not found" };

/**
 * Brings its own navigation: no route group matches an unknown URL, so none
 * of the group layouts that mount the shell wrap this page.
 */
export default async function NotFound() {
  const tr = translator(await getLocale());
  return (
    <AppShell>
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-gradient text-7xl font-bold">404</p>
        <h1 className="text-2xl font-bold">{tr("errors.notFoundTitle")}</h1>
        <p className="text-sm text-muted-foreground">{tr("errors.notFoundBody")}</p>
        <Button asChild>
          <Link href="/">{tr("common.home")}</Link>
        </Button>
      </div>
    </AppShell>
  );
}
