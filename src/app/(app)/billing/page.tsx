import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Coins } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getBalance, getLedger } from "@/lib/credits";
import { CREDIT_PACKS } from "@/lib/pricing";
import { isCreemConfigured } from "@/lib/creem";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BuyCreditsButton } from "@/components/shared/buy-credits-button";

export const metadata: Metadata = { title: "Billing" };
export const dynamic = "force-dynamic";

export default async function BillingPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/billing");

  const balance = getBalance(session.userId);
  const purchases = getLedger(session.userId, 50).filter(
    (e) => e.reason === "purchase" || e.reason === "revoke",
  );
  const configured = isCreemConfigured();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-bold">Billing</h1>
      <p className="text-sm text-muted-foreground">
        Credit packs are one-time purchases processed by Creem. Credits never expire.
      </p>

      {!configured && (
        <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
          Payments are not configured yet (missing Creem API keys). Set
          <code className="mx-1 rounded bg-amber-100 px-1">CREEM_API_KEY</code>
          and product IDs in your environment to enable checkout.
        </div>
      )}

      <div className="mt-6 flex items-center gap-2 rounded-xl border px-4 py-3">
        <Coins className="size-5 text-amber-500" />
        <span className="text-xl font-bold">{balance.toLocaleString("en-US")}</span>
        <span className="text-sm text-muted-foreground">credits available</span>
      </div>

      <section className="mt-8">
        <h2 className="mb-3 font-semibold">Buy credits</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {CREDIT_PACKS.map((pack) => (
            <Card key={pack.id}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{pack.name}</CardTitle>
                <p className="text-2xl font-bold">
                  ${pack.priceUsd}
                  <span className="ml-1 text-sm font-normal text-muted-foreground">
                    / {pack.credits.toLocaleString("en-US")} credits
                  </span>
                </p>
              </CardHeader>
              <CardContent>
                <BuyCreditsButton
                  packId={pack.id}
                  label="Buy"
                  variant="outline"
                  className="w-full"
                />
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="mb-3 font-semibold">Purchase history</h2>
        <Card>
          <CardContent className="p-0">
            {purchases.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">No purchases yet.</p>
            ) : (
              <div className="divide-y">
                {purchases.map((p) => (
                  <div key={p.id} className="flex items-center justify-between px-4 py-3 text-sm">
                    <div>
                      <p className="font-medium">
                        {p.reason === "purchase"
                          ? `${(p.meta as { packId?: string })?.packId ?? ""} pack`
                          : "Purchase revoked (refunded)"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(p.createdAt).toLocaleString("en-US")}
                      </p>
                    </div>
                    <Badge variant={p.reason === "purchase" ? "success" : "destructive"}>
                      {p.delta > 0 ? "+" : ""}
                      {p.delta} credits
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <p className="mt-8 text-sm text-muted-foreground">
        Questions about a charge? Email us from{" "}
        <Link href="/privacy-policy" className="text-primary hover:underline">
          the support address on our privacy page
        </Link>
        .
      </p>
    </div>
  );
}
