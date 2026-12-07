import type { Metadata } from "next";
import { PricingClient } from "@/components/shared/pricing-client";
import { getLocale, translator } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const tr = translator(locale);
  return {
    title: tr("seo.pricingTitle"),
    description: tr("seo.pricingDescription"),
    alternates: { canonical: "/pricing" },
  };
}

export default function PricingPage() {
  return <PricingClient />;
}
