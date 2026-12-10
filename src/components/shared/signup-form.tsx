"use client";

import Link from "@/components/shared/localized-link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Coins, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SIGNUP_BONUS_CREDITS } from "@/lib/pricing";
import { useI18n } from "@/lib/i18n/provider";
import { apiErrorMessage } from "@/lib/client-api";

// The password hasher on the server accepts at most 72 bytes.
const MAX_PASSWORD_LENGTH = 72;

export default function SignupForm() {
  const router = useRouter();
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      toast.error(t("auth.tooShort"));
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        toast.error(await apiErrorMessage(res, t("toasts.authFailed")));
        return;
      }
      const data = await res.json();
      if (data.emailSent) toast.success(t("auth.createdToast"));
      else toast.warning(t("auth.emailFailed"));
      router.push("/dashboard");
      router.refresh();
    } catch {
      toast.error(t("toasts.networkError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">{t("auth.signupTitle")}</CardTitle>
          <CardDescription className="flex items-center gap-1">
            <Coins className="size-4 text-amber-500" />
            {t("auth.signupSubtitle", { credits: SIGNUP_BONUS_CREDITS })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">{t("auth.email")}</Label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("auth.emailPh")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">{t("auth.passwordLabel")}</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={MAX_PASSWORD_LENGTH}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("auth.passwordPh")}
              />
            </div>
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? <LoaderCircle className="animate-spin" /> : t("auth.signupBtn")}
            </Button>
          </form>
          <p className="mt-4 text-center text-xs text-muted-foreground">
            {t("auth.legalPrefix")}{" "}
            <Link href="/terms-of-service" className="underline hover:text-foreground">
              {t("legal.termsTitle")}
            </Link>{" "}
            {t("auth.legalJoin")}{" "}
            <Link href="/privacy-policy" className="underline hover:text-foreground">
              {t("legal.privacyTitle")}
            </Link>
          </p>
          <p className="mt-3 text-center text-sm text-muted-foreground">
            {t("auth.hasAccount")}{" "}
            <Link href="/login" className="font-medium text-primary hover:underline">
              {t("auth.loginCta")}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
