"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, LoaderCircle } from "lucide-react";
import { useI18n } from "@/lib/i18n/provider";
import { apiGet } from "@/lib/client-api";

/**
 * Polls the credit balance until the purchase lands (webhook is usually
 * near-instant, Creem retries up to ~24h on failure).
 */
export function CreditPoller({
  initialBalance,
  expectedCredits,
}: {
  initialBalance: number;
  expectedCredits: number;
}) {
  const { t } = useI18n();
  const [balance, setBalance] = useState(initialBalance);
  const [landed, setLanded] = useState(false);
  const attempts = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const target = initialBalance + expectedCredits;
    timerRef.current = setInterval(async () => {
      attempts.current += 1;
      if (attempts.current > 12) {
        if (timerRef.current) clearInterval(timerRef.current);
        return;
      }
      try {
        const data = await apiGet<{ balance: number }>("/api/credits");
        setBalance(data.balance);
        if (data.balance >= target) {
          setLanded(true);
          if (timerRef.current) clearInterval(timerRef.current);
        }
      } catch {
        // transient poll errors are fine
      }
    }, 2500);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [initialBalance, expectedCredits]);

  if (landed) {
    return (
      <p className="flex items-center justify-center gap-1.5 text-sm font-medium text-emerald-500">
        <CheckCircle2 className="size-4" />{" "}
        {t("billing.added", {
          credits: expectedCredits.toLocaleString("en-US"),
          balance: balance.toLocaleString("en-US"),
        })}
      </p>
    );
  }
  return (
    <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
      <LoaderCircle className="size-3.5 animate-spin" />{" "}
      {t("billing.waitingPoll", { balance: balance.toLocaleString("en-US") })}
    </p>
  );
}
