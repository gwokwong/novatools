import HomeClient from "@/components/shared/home-client";
import { getLocale, translator } from "@/lib/i18n/server";
import { pageMetadata } from "@/lib/seo";
import { site } from "@/lib/site";

export async function generateMetadata() {
  const locale = await getLocale();
  const tr = translator(locale);
  const title = tr("seo.homeTitle", { name: site.name });
  return { ...pageMetadata("/", locale, title, tr("seo.homeDescription")), title: { absolute: title } };
}

export default function HomePage() {
  return <HomeClient />;
}
