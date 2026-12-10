"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, LoaderCircle } from "lucide-react";
import { useI18n } from "@/lib/i18n/provider";
import { apiGet } from "@/lib/client-api";

/**
 * Polls the credit balance until the purchase lands (webhook is usually
 * near-instant, Creem retries up to ~24h on failure).
 */
export function CreditPoller({
  initialBalance,
  initialCredits,
  checkoutId,
}: {
  initialBalance: number;
  initialCredits: number;
  checkoutId?: string;
}) {
  const { t } = useI18n();
  const [balance, setBalance] = useState(initialBalance);
  const [credits, setCredits] = useState(initialCredits);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (!checkoutId || initialCredits > 0) return;
    let stopped = false;
    let attempts = 0;
    const timer = setInterval(async () => {
      attempts += 1;
      if (attempts > 12) {
        clearInterval(timer);
        setTimedOut(true);
        return;
      }
      try {
        const data = await apiGet<{ balance: number; ledger: { reason: string; delta: number; meta: { checkoutId?: string } | null }[] }>("/api/credits");
        if (stopped) return;
        setBalance(data.balance);
        const purchase = data.ledger.find((entry) => entry.reason === "purchase" && entry.meta?.checkoutId === checkoutId);
        if (purchase && purchase.delta > 0) {
          setCredits(purchase.delta);
          clearInterval(timer);
        }
      } catch {
        // transient poll errors are fine
      }
    }, 2500);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [checkoutId, initialCredits]);

  const confirmedCredits = initialCredits > 0 ? initialCredits : credits;
  if (confirmedCredits > 0) {
    return (
      <p className="flex items-center justify-center gap-1.5 text-sm font-medium text-emerald-500">
        <CheckCircle2 className="size-4" />{" "}
        {t("billing.added", {
          credits: confirmedCredits.toLocaleString("en-US"),
          balance: (initialCredits > 0 ? initialBalance : balance).toLocaleString("en-US"),
        })}
      </p>
    );
  }
  if (timedOut || !checkoutId) {
    return <p className="text-sm text-muted-foreground">{t("billing.pendingConfirmation")}</p>;
  }
  return (
    <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
      <LoaderCircle className="size-3.5 animate-spin" />{" "}
      {t("billing.waitingPoll", { balance: balance.toLocaleString("en-US") })}
    </p>
  );
}
