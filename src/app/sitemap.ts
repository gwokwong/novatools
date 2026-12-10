import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { PUBLIC_PATHS, localizedPath } from "@/lib/i18n/routing";
import { absoluteUrl, languageAlternates } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  // Do not manufacture modification dates on every build/request.
  return PUBLIC_PATHS.flatMap((path) => (["en", "zh"] as const).map((locale) => ({
    url: absoluteUrl(localizedPath(path, locale)),
    alternates: { languages: languageAlternates(path) },
    ...(["/privacy-policy", "/terms-of-service"].includes(path) ? { lastModified: site.legalUpdated } : {}),
  })));
}
