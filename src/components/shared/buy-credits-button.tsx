"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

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
  const [busy, setBusy] = useState(false);

  async function buy() {
    setBusy(true);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packId }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          router.push(`/login?next=/pricing`);
          return;
        }
        toast.error(data?.error ?? "Could not start checkout");
        return;
      }
      window.location.href = data.checkoutUrl;
    } catch {
      toast.error("Network error, please retry");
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
