"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { apiErrorMessage } from "@/lib/client-api";

/** Buy a credit pack: creates a Creem checkout and redirects to it. */
export function BuyCreditsButton({
  packId,
  label,
  variant = "default",
  className,
}: {
  packId: string;
  label: string;
  variant?: "default" | "outline" | "secondary";
  className?: string;
}) {
  const router = useRouter();
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);

  async function buy() {
    setBusy(true);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packId }),
      });
      if (!res.ok) {
        if (res.status === 401) {
          router.push(`/login?next=/pricing`);
          return;
        }
        toast.error(await apiErrorMessage(res, t("toasts.checkoutFailed")));
        return;
      }
      const data: { checkoutUrl?: string } | null = await res.json().catch(() => null);
      // Creem's hosted checkout is on another origin: this must be a full
      // navigation, not router.push.
      if (!data?.checkoutUrl) {
        toast.error(t("toasts.checkoutFailed"));
        return;
      }
      window.location.href = data.checkoutUrl;
    } catch {
      toast.error(t("toasts.networkError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button onClick={buy} disabled={busy} variant={variant} className={className}>
      {busy ? <LoaderCircle className="animate-spin" /> : label}
    </Button>
  );
}
