import type { Metadata } from "next";
import type { Locale } from "./i18n/config";
import { localizedPath } from "./i18n/routing";
import { site } from "./site";

export function absoluteUrl(path: string): string {
  return new URL(path, site.url).href;
}

export function languageAlternates(path: string) {
  return {
    en: absoluteUrl(localizedPath(path, "en")),
    "zh-CN": absoluteUrl(localizedPath(path, "zh")),
    "x-default": absoluteUrl(localizedPath(path, "en")),
  };
}

export function pageMetadata(path: string, locale: Locale, title: string, description: string): Metadata {
  const url = absoluteUrl(localizedPath(path, locale));
  const images = [{ url: absoluteUrl("/opengraph-image"), width: 1200, height: 630, alt: `${site.name} — AI tools for images, writing and work` }];
  return {
    title,
    description,
    alternates: { canonical: url, languages: languageAlternates(path) },
    openGraph: {
      title, description, url, siteName: site.name, type: "website",
      locale: locale === "zh" ? "zh_CN" : "en_US",
      alternateLocale: locale === "zh" ? "en_US" : "zh_CN",
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
