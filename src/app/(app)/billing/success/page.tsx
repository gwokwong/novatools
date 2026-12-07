import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, LoaderCircle } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getBalance } from "@/lib/credits";
import { getPack } from "@/lib/pricing";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Payment received" };
export const dynamic = "force-dynamic";

export default async function BillingSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ pack?: string; checkout_id?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login?next=/billing");
  const { pack: packId } = await searchParams;
  const pack = packId ? getPack(packId) : undefined;
  const balance = getBalance(session.userId);

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <CheckCircle2 className="mx-auto size-12 text-emerald-500" />
          <CardTitle className="mt-2 text-xl">Payment confirmed</CardTitle>
          <CardDescription>
            Thank you! Your credits are being added to your account.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-3xl font-bold">{balance.toLocaleString("en-US")}</p>
          <p className="text-sm text-muted-foreground">
            credits currently available
            {pack ? ` (just bought: ${pack.name} — ${pack.credits} credits)` : ""}
          </p>
          <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <LoaderCircle className="size-3.5 animate-spin" />
            If your new credits aren&apos;t visible yet, refresh in a few seconds —
            confirmation arrives via webhook.
          </p>
          <div className="flex justify-center gap-2">
            <Button asChild>
              <Link href="/dashboard">Go to dashboard</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/billing">Billing history</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
