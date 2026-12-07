import Link from "next/link";
import { Sparkles } from "lucide-react";
import { site, tools } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <p className="flex items-center gap-2 font-bold">
            <Sparkles className="size-4 text-primary" /> {site.name}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">{site.tagline}.</p>
        </div>
        <div>
          <p className="text-sm font-semibold">Tools</p>
          <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
            {tools.map((t) => (
              <li key={t.key}>
                <Link href={t.href} className="hover:text-foreground">
                  {t.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold">Company</p>
          <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
            <li>
              <Link href="/pricing" className="hover:text-foreground">
                Pricing
              </Link>
            </li>
            <li>
              <Link href="/privacy-policy" className="hover:text-foreground">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms-of-service" className="hover:text-foreground">
                Terms of Service
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t py-4 text-center text-xs text-muted-foreground">
        © {site.foundedYear} {site.name}. All rights reserved.
      </div>
    </footer>
  );
}
