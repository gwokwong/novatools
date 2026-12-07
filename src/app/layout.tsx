import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { I18nProvider } from "@/lib/i18n/provider";
import { getLocale, translator } from "@/lib/i18n/server";
import { site } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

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
    openGraph: {
      siteName: site.name,
      type: "website",
    },
  };
}

/** Applies the saved theme before first paint to avoid a flash. Dark is default. */
const themeInitScript = `(function(){try{var t=localStorage.getItem("nova-theme");if(t==="light"){document.documentElement.classList.add("light")}}catch(e){}})();`;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    <html
      lang={locale === "zh" ? "zh-CN" : "en"}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <I18nProvider locale={locale}>{children}</I18nProvider>
        <Toaster />
      </body>
    </html>
  );
}
