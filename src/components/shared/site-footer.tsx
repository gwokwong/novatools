"use client";

import Link from "@/components/shared/localized-link";
import { site, tools } from "@/lib/site";
import { useI18n } from "@/lib/i18n/provider";

/** Slim footer: legal links + tool directory for crawlers. */
export function SiteFooter() {
  const { t } = useI18n();
  return (
    <footer className="border-t border-border/60">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row">
        <p>
          © {site.foundedYear} {site.name}. {t("common.allRights")}
        </p>
        <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          {tools.slice(0, 4).map((tool) => (
            <Link key={tool.key} href={tool.href} className="hover:text-foreground">
              {t(`tools.${tool.key}.name`)}
            </Link>
          ))}
          <Link href="/pricing" className="hover:text-foreground">
            {t("common.pricing")}
          </Link>
          <Link href="/privacy-policy" className="hover:text-foreground">
            {t("common.privacy")}
          </Link>
          <Link href="/terms-of-service" className="hover:text-foreground">
            {t("common.terms")}
          </Link>
          <a href={`mailto:${site.supportEmail}`} className="hover:text-foreground">
            {site.supportEmail}
          </a>
        </nav>
      </div>
    </footer>
  );
}
