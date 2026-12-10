"use client";

import Link from "@/components/shared/localized-link";
import { ChevronRight, Coins } from "lucide-react";
import { useI18n } from "@/lib/i18n/provider";
import { tools } from "@/lib/site";
import { ToolArt } from "./tool-art";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { absoluteUrl, serializeJsonLd } from "@/lib/seo";
import { localizedPath } from "@/lib/i18n/routing";

export interface FaqItem {
  q: string;
  a: string;
}

/**
 * Shared layout for tool pages: breadcrumb, title + cost badge, the tool UI,
 * then SEO sections (how it works, FAQ with JSON-LD). Content is passed in
 * already-localized by the page (server) so this stays presentational.
 */
export function ToolPageShell({
  toolName,
  toolHref,
  intro,
  costLabel,
  children,
  howItWorks,
  faqs,
}: {
  toolName: string;
  toolHref: string;
  intro: string;
  costLabel: string;
  children: React.ReactNode;
  howItWorks: string[];
  faqs: FaqItem[];
}) {
  const { t, locale } = useI18n();
  const tool = tools.find((entry) => entry.href === toolHref);
  const url = absoluteUrl(localizedPath(toolHref, locale));
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [{
      "@type": "WebApplication", "@id": `${url}#application`, name: toolName,
      url, description: intro, inLanguage: locale === "zh" ? "zh-CN" : "en",
      applicationCategory: "BusinessApplication", operatingSystem: "Any",
      browserRequirements: "Requires a modern web browser and an account",
      provider: { "@id": absoluteUrl("/#organization") },
      image: absoluteUrl(`/tool-icons/${tool?.key ?? "humanize"}.svg`),
    }, {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: t("common.home"), item: absoluteUrl(localizedPath("/", locale)) },
        { "@type": "ListItem", position: 2, name: toolName, item: url },
      ],
    }, {
      "@type": "FAQPage", "@id": `${url}#faq`, inLanguage: locale === "zh" ? "zh-CN" : "en",
      mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    }],
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <nav className="mb-4 flex items-center gap-1 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          {t("common.home")}
        </Link>
        <ChevronRight className="size-3.5" />
        <Link href={toolHref} className="text-foreground">
          {toolName}
        </Link>
      </nav>

      <div className="flex flex-wrap items-center gap-3">
        <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10"><ToolArt name={tools.find((tool) => tool.href === toolHref)?.icon ?? "wand-sparkles"} className="size-14" /></span>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          <span className="text-gradient">{toolName}</span>
        </h1>
        <Badge variant="secondary" className="gap-1 border border-amber-500/30 bg-amber-500/10 text-amber-500">
          <Coins className="size-3 text-amber-400" /> {costLabel}
        </Badge>
      </div>
      <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted-foreground">{intro}</p>

      <Card className="mt-8 p-4 sm:p-6 shadow-xl shadow-black/20">{children}</Card>

      <section className="mt-14">
        <h2 className="text-xl font-bold">{t("toolPage.howTitle")}</h2>
        <ol className="mt-4 space-y-3">
          {howItWorks.map((step, i) => (
            <li key={i} className="flex gap-3 text-sm text-muted-foreground">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-primary">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-bold">{t("toolPage.faqTitle")}</h2>
        <div className="mt-4 space-y-4">
          {faqs.map((f) => (
            <div key={f.q} className="rounded-lg border p-4">
              <p className="font-medium">{f.q}</p>
              <p className="mt-1.5 text-sm text-muted-foreground">{f.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

