import Link from "next/link";
import { site, tools } from "@/lib/site";

/** Slim footer: legal links + tool directory for crawlers. */
export function SiteFooter() {
  return (
    <footer className="border-t border-border/60">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row">
        <p>
          © {site.foundedYear} {site.name}. All rights reserved.
        </p>
        <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          {tools.slice(0, 4).map((t) => (
            <Link key={t.key} href={t.href} className="hover:text-foreground">
              {t.name}
            </Link>
          ))}
          <Link href="/pricing" className="hover:text-foreground">
            Pricing
          </Link>
          <Link href="/privacy-policy" className="hover:text-foreground">
            Privacy
          </Link>
          <Link href="/terms-of-service" className="hover:text-foreground">
            Terms
          </Link>
        </nav>
      </div>
    </footer>
  );
}
