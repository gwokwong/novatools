import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { PricingClient } from "@/components/shared/pricing-client";
import { getLocale, translator } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const tr = translator(locale);
  return pageMetadata("/pricing", locale, tr("seo.pricingTitle"), tr("seo.pricingDescription"));
}

export default function PricingPage() {
  return <PricingClient />;
}
