import type { Metadata } from "next";
import { Toaster } from "@/components/ui/sonner";
import { I18nProvider } from "@/lib/i18n/provider";
import { getLocale, translator } from "@/lib/i18n/server";
import { site } from "@/lib/site";
import { LIGHT_CLASS, THEME_STORAGE_KEY } from "@/lib/theme";
import { absoluteUrl, serializeJsonLd } from "@/lib/seo";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const tr = translator(locale);
  return {
    title: {
      default: tr("seo.homeTitle", { name: site.name }),
      template: `%s | ${site.name}`,
    },
    description: tr("seo.homeDescription"),
    metadataBase: new URL(site.url),
    verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
    openGraph: {
      siteName: site.name,
      type: "website",
    },
  };
}

/**
 * Applies the saved theme before first paint to avoid a flash. Dark is the
 * default. It must stay a self-contained string: bundles load later.
 */
const themeInitScript = `(function(){try{if(localStorage.getItem("${THEME_STORAGE_KEY}")==="light"){document.documentElement.classList.add("${LIGHT_CLASS}")}}catch(e){}})();`;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    <html
      lang={locale === "zh" ? "zh-CN" : "en"}
      className="h-full antialiased"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd({
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "Organization", "@id": absoluteUrl("/#organization"), name: site.name, url: site.url, logo: absoluteUrl("/brand.svg") },
            { "@type": "WebSite", "@id": absoluteUrl("/#website"), name: site.name, url: site.url, inLanguage: ["en", "zh-CN"], publisher: { "@id": absoluteUrl("/#organization") } },
          ],
        }) }} />
        <I18nProvider locale={locale}>{children}</I18nProvider>
        <Toaster />
      </body>
    </html>
  );
}
