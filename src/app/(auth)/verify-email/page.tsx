import type { Metadata } from "next";
import { VerifyEmail } from "@/components/shared/email-verification";

export const metadata: Metadata = { title: "Verify email", referrer: "no-referrer" };

export default function VerifyEmailPage() {
  return <VerifyEmail />;
}
