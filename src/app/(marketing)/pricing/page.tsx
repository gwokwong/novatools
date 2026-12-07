import type { Metadata } from "next";
import { Check, Coins } from "lucide-react";
import { CREDIT_PACKS, SIGNUP_BONUS_CREDITS, TOOL_COSTS } from "@/lib/pricing";
import { site, tools } from "@/lib/site";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BuyCreditsButton } from "@/components/shared/buy-credits-button";

export const metadata: Metadata = {
  title: "Pricing — Pay-as-you-go Credits, No Subscription",
  description:
    "Simple credit packs from $5.9. Credits never expire and work across all 8 AI tools: background removal, headshots, humanizer, resume optimizer and more.",
  alternates: { canonical: "/pricing" },
};

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14">
      <div className="text-center">
        <Badge variant="secondary" className="mb-3">
          <Coins className="mr-1 size-3" /> {SIGNUP_BONUS_CREDITS} free credits on signup
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Pay-as-you-go credits
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          No subscription. No monthly bill. Grab a pack when you need it — credits
          never expire and work on every tool.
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
              className={
                pack.featured ? "rounded-[calc(0.75rem)] bg-card" : "contents"
              }
            >
              {pack.featured && (
                <Badge className="absolute -top-3 left-1/2 z-10 -translate-x-1/2 bg-gradient-to-r from-indigo-500 to-fuchsia-500 text-white">
                  Most popular
                </Badge>
              )}
              <CardHeader>
                <CardTitle>{pack.name}</CardTitle>
                <CardDescription>
                  <span className="text-3xl font-bold text-foreground">
                    ${pack.priceUsd}
                  </span>
                  <span className="ml-2 text-sm">
                    {pack.credits.toLocaleString("en-US")} credits
                  </span>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2 text-sm">
                  {pack.perks.map((perk) => (
                    <li key={perk} className="flex items-center gap-2">
                      <Check className="size-4 text-emerald-500" /> {perk}
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-muted-foreground">
                  ≈ ${((pack.priceUsd / pack.credits) * 100).toFixed(1)} per 100 credits
                </p>
                <BuyCreditsButton
                  packId={pack.id}
                  label={`Buy ${pack.name}`}
                  variant={pack.featured ? "default" : "outline"}
                  className="w-full"
                />
              </CardContent>
            </div>
          </Card>
        ))}
      </div>

      <section className="mt-14">
        <h2 className="text-xl font-bold">What costs what</h2>
        <div className="mt-4 overflow-hidden rounded-xl border">
          <table className="w-full text-sm">
            <tbody>
              {tools.map((tool, i) => (
                <tr key={tool.key} className={i % 2 === 0 ? "bg-muted/50" : ""}>
                  <td className="px-4 py-2.5">{tool.name}</td>
                  <td className="px-4 py-2.5 text-right font-medium">
                    {TOOL_COSTS[tool.key]} credit{TOOL_COSTS[tool.key] > 1 ? "s" : ""}
                    {["detect", "humanize"].includes(tool.key) ? " / 1k words" : ""}
                    {tool.key === "compliance" ? " (fix: 1 more)" : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          AI headshot pack: 100 credits for 8 images. Failed tool runs are refunded
          automatically. Checkout and taxes handled by Creem ({site.name} never sees
          your card details).
        </p>
      </section>
    </div>
  );
}
