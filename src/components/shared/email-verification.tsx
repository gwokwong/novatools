"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import Link from "@/components/shared/localized-link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiErrorMessage } from "@/lib/client-api";
import { useI18n } from "@/lib/i18n/provider";
import { SIGNUP_BONUS_CREDITS } from "@/lib/pricing";

export function VerificationNotice({ email }: { email: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function resend() {
    setBusy(true);
    try {
      const res = await fetch("/api/auth/resend-verification", { method: "POST" });
      if (!res.ok) {
        toast.error(await apiErrorMessage(res, t("auth.emailFailed")));
        return;
      }
      const data = await res.json();
      if (data.emailVerified) router.refresh();
      else toast.success(t("auth.emailSent"));
    } catch {
      toast.error(t("toasts.networkError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-6 space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
      <p className="font-medium">{t("auth.verifyTitle")}</p>
      <p className="break-words text-sm text-muted-foreground">
        {t("auth.verifyNotice", { email, credits: SIGNUP_BONUS_CREDITS })}
      </p>
      <Button variant="outline" disabled={busy} onClick={resend}>
        {busy && <LoaderCircle className="animate-spin" />}
        {t("auth.resendEmail")}
      </Button>
    </div>
  );
}

export function VerifyEmail() {
  const { t } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState("");

  async function verify() {
    const token = window.location.hash.slice(1);
    if (!/^[a-f0-9]{64}$/.test(token)) {
      setError(t("auth.invalidVerification"));
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      if (!res.ok) {
        setError(await apiErrorMessage(res, t("auth.invalidVerification")));
        return;
      }
      setVerified(true);
      window.history.replaceState(null, "", window.location.pathname);
      router.refresh();
    } catch {
      setError(t("toasts.networkError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      <Card className="w-full max-w-sm">
        <CardHeader><CardTitle>{t("auth.verifyTitle")}</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {t(verified ? "auth.verified" : "auth.verifyInstructions", { credits: SIGNUP_BONUS_CREDITS })}
          </p>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {!verified && <Button onClick={verify} disabled={busy} className="w-full">
            {busy && <LoaderCircle className="animate-spin" />}{t("auth.verifyButton")}
          </Button>}
          <Button asChild variant="outline" className="w-full"><Link href="/dashboard">{t("auth.openDashboard")}</Link></Button>
        </CardContent>
      </Card>
    </div>
  );
}
