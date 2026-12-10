import type { Metadata } from "next";
import Link from "@/components/shared/localized-link";
import { redirect } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getCreditAccount } from "@/lib/credits";
import { getLocale, translator } from "@/lib/i18n/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CreditPoller } from "@/components/shared/credit-poller";

export const metadata: Metadata = { title: "Payment confirmation" };
export const dynamic = "force-dynamic";

export default async function BillingSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout_id?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login?next=/billing");
  const locale = await getLocale();
  const tr = translator(locale);
  const { checkout_id: checkoutId } = await searchParams;
  const { balance, ledger } = await getCreditAccount();
  const purchase = checkoutId
    ? ledger.find((entry) => entry.reason === "purchase" && entry.meta?.checkoutId === checkoutId)
    : undefined;

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <CheckCircle2 className="mx-auto size-12 text-emerald-500" />
          <CardTitle className="mt-2 text-xl">{tr("billing.paidTitle")}</CardTitle>
          <CardDescription>{tr("billing.paidSubtitle")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <CreditPoller
            key={checkoutId ?? "unverified"}
            initialBalance={balance}
            initialCredits={purchase?.delta ?? 0}
            checkoutId={checkoutId}
          />
          <div className="flex justify-center gap-2">
            <Button asChild>
              <Link href="/dashboard">{tr("billing.goDashboard")}</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/billing">{tr("billing.historyCta")}</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
