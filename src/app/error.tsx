"use client";

import { useEffect } from "react";
import Link from "@/components/shared/localized-link";
import { useI18n } from "@/lib/i18n/provider";
import { applyStoredTheme } from "@/lib/theme";
import { Button } from "@/components/ui/button";

/**
 * Fallback for a failed page render, for example when the API is unreachable
 * from a server component. It renders inside the root layout (so it has the
 * site's translations) but outside the route groups, hence no navigation.
 */
export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const { t } = useI18n();

  useEffect(() => {
    console.error(error);
    // React rebuilds <html> when it swaps the tree for this fallback, which
    // drops the theme class the pre-paint script had added.
    applyStoredTheme();
  }, [error]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-bold">{t("errors.title")}</h1>
      <p className="max-w-md text-sm text-muted-foreground">{t("errors.description")}</p>
      <div className="flex gap-2">
        <Button onClick={() => retry()}>{t("errors.retry")}</Button>
        <Button variant="outline" asChild>
          <Link href="/">{t("common.home")}</Link>
        </Button>
      </div>
    </div>
  );
}
