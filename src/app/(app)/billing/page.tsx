import type { Metadata } from "next";
import Link from "@/components/shared/localized-link";
import { redirect } from "next/navigation";
import { Coins } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getCreditAccount } from "@/lib/credits";
import { CREDIT_PACKS, formatUsd, getPack } from "@/lib/pricing";
import { serverApi } from "@/lib/server-api";
import { getLocale, translator } from "@/lib/i18n/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BuyCreditsButton } from "@/components/shared/buy-credits-button";

export const metadata: Metadata = { title: "Billing" };
export const dynamic = "force-dynamic";

export default async function BillingPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/billing");

  const locale = await getLocale();
  const tr = translator(locale);

  const { balance, ledger } = await getCreditAccount();
  const purchases = ledger.filter(
    (e) => e.reason === "purchase" || e.reason === "revoke",
  );
  const purchaseLabel = (entry: (typeof purchases)[number]) => {
    const pack = getPack(entry.meta?.packId ?? "");
    return pack
      ? `${tr(`pricing.packs.${pack.id}.name`)} · ${Math.abs(entry.delta).toLocaleString("en-US")} ${tr("common.credits")}`
      : tr("dashboard.reasons.purchase");
  };
  const { configured } = await serverApi<{ configured: boolean }>("/api/billing/checkout");

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-bold">{tr("billing.title")}</h1>
      <p className="text-sm text-muted-foreground">{tr("billing.subtitle")}</p>

      {!configured && (
        <div className="mt-4 rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-600 dark:text-amber-400">
          {tr("billing.notConfigured")}
        </div>
      )}

      <div className="mt-6 flex items-center gap-2 rounded-xl border px-4 py-3">
        <Coins className="size-5 text-amber-400" />
        <span className="text-xl font-bold">{balance.toLocaleString("en-US")}</span>
        <span className="text-sm text-muted-foreground">
          {tr("billing.creditsAvailable")}
        </span>
      </div>

      <section className="mt-8">
        <h2 className="mb-3 font-semibold">{tr("dashboard.buyCredits")}</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {CREDIT_PACKS.map((pack) => (
            <Card key={pack.id}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">
                  {tr(`pricing.packs.${pack.id}.name`)}
                </CardTitle>
                <p className="text-2xl font-bold">
                  {formatUsd(pack.priceUsd)}
                  <span className="ml-1 text-sm font-normal text-muted-foreground">
                    / {pack.credits.toLocaleString("en-US")} {tr("common.credits")}
                  </span>
                </p>
              </CardHeader>
              <CardContent>
                <BuyCreditsButton
                  packId={pack.id}
                  label={tr("billing.buy")}
                  variant="outline"
                  className="w-full"
                />
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="mb-3 font-semibold">{tr("billing.history")}</h2>
        <Card>
          <CardContent className="p-0">
            {purchases.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">
                {tr("billing.noPurchases")}
              </p>
            ) : (
              <div className="divide-y">
                {purchases.map((p) => (
                  <div key={p.id} className="flex items-center justify-between px-4 py-3 text-sm">
                    <div>
                      <p className="font-medium">
                        {p.reason === "purchase" ? purchaseLabel(p) : tr("dashboard.revokedLabel")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(p.createdAt).toLocaleString(
                          locale === "zh" ? "zh-CN" : "en-US",
                        )}
                      </p>
                    </div>
                    <Badge variant={p.reason === "purchase" ? "success" : "destructive"}>
                      {p.delta > 0 ? "+" : ""}
                      {p.delta} {tr("common.credits")}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <p className="mt-8 text-sm text-muted-foreground">
        {tr("billing.support")}{" "}
        <Link href="/privacy-policy" className="text-primary hover:underline">
          {tr("billing.supportLink")}
        </Link>
        .
      </p>
    </div>
  );
}
