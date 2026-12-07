"use client";

import Link from "next/link";
import { Check, Coins } from "lucide-react";
import { CREDIT_PACKS, TOOL_COSTS, SIGNUP_BONUS_CREDITS } from "@/lib/pricing";
import { site, tools } from "@/lib/site";
import { useI18n } from "@/lib/i18n/provider";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BuyCreditsButton } from "@/components/shared/buy-credits-button";

export function PricingClient() {
  const { t, raw } = useI18n();

  return (
    <div className="mx-auto max-w-5xl px-4 py-14">
      <div className="text-center">
        <Badge variant="secondary" className="mb-3 border border-amber-500/30 bg-amber-500/10 text-amber-500">
          <Coins className="mr-1 size-3" />{" "}
          {t("pricing.badge", { credits: SIGNUP_BONUS_CREDITS })}
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {t("pricing.title")}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          {t("pricing.subtitle")}
        </p>
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {CREDIT_PACKS.map((pack) => (
          <Card
            key={pack.id}
            className={
              pack.featured
                ? "relative border-transparent bg-gradient-to-b from-indigo-500/40 via-fuchsia-500/20 to-transparent p-[1.5px] shadow-xl shadow-fuchsia-500/10"
                : "relative"
            }
          >
            <div
              className={pack.featured ? "rounded-[calc(0.75rem)] bg-card" : "contents"}
            >
              {pack.featured && (
                <Badge className="absolute -top-3 left-1/2 z-10 -translate-x-1/2 bg-gradient-to-r from-indigo-500 to-fuchsia-500 text-white">
                  {t("pricing.mostPopular")}
                </Badge>
              )}
              <CardHeader>
                <CardTitle>{t(`pricing.packs.${pack.id}.name`)}</CardTitle>
                <CardDescription>
                  <span className="text-3xl font-bold text-foreground">
                    ${pack.priceUsd}
                  </span>
                  <span className="ml-2 text-sm">
                    {pack.credits.toLocaleString("en-US")} {t("common.credits")}
                  </span>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2 text-sm">
                  {((raw(`pricing.packs.${pack.id}.perks`) as string[]) ?? []).map(
                    (perk: string) => (
                      <li key={perk} className="flex items-center gap-2">
                        <Check className="size-4 text-emerald-500" /> {perk}
                      </li>
                    ),
                  )}
                </ul>
                <p className="text-xs text-muted-foreground">
                  {t("pricing.per100", {
                    price: ((pack.priceUsd / pack.credits) * 100).toFixed(1),
                  })}
                </p>
                <BuyCreditsButton
                  packId={pack.id}
                  label={t("pricing.buy", { pack: t(`pricing.packs.${pack.id}.name`) })}
                  variant={pack.featured ? "default" : "outline"}
                  className="w-full"
                />
              </CardContent>
            </div>
          </Card>
        ))}
      </div>

      <section className="mt-14">
        <h2 className="text-xl font-bold">{t("pricing.whatCostsWhat")}</h2>
        <div className="mt-4 overflow-hidden rounded-xl border">
          <table className="w-full text-sm">
            <tbody>
              {tools.map((tool, i) => {
                const cost = TOOL_COSTS[tool.key];
                const unit = ["detect", "humanize"].includes(tool.key)
                  ? ` ${t("pricing.per1k")}`
                  : "";
                const fix = tool.key === "compliance" ? t("pricing.fixNote") : "";
                return (
                  <tr key={tool.key} className={i % 2 === 0 ? "bg-muted/50" : ""}>
                    <td className="px-4 py-2.5">{t(`tools.${tool.key}.name`)}</td>
                    <td className="px-4 py-2.5 text-right font-medium">
                      {cost} {t(cost > 1 ? "common.credits" : "common.credit")}
                      {unit}
                      {fix}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          {t("pricing.note", { site: site.name })}
        </p>
      </section>
    </div>
  );
}
