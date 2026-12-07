import type { MetadataRoute } from "next";
import { site, tools } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = site.url.replace(/\/$/, "");
  const now = new Date();
  return [
    { url: base, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/pricing`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    ...tools.map((tool) => ({
      url: `${base}${tool.href}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.9,
    })),
    { url: `${base}/privacy-policy`, lastModified: now, priority: 0.3 },
    { url: `${base}/terms-of-service`, lastModified: now, priority: 0.3 },
  ];
}
