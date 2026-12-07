import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `How ${site.name} collects, uses and protects your data.`,
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-3xl font-bold">Privacy Policy</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Last updated: {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
      </p>
      <div className="mt-8 space-y-6 text-sm leading-relaxed [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_p]:text-muted-foreground [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5 [&_ul]:text-muted-foreground">
        <p>
          This is a template policy. Replace bracketed placeholders and have counsel
          review before relying on it. You can generate a policy tailored to your own
          business with our{" "}
          <a href="/privacy-policy-generator" className="text-primary hover:underline">
            Privacy Policy Generator
          </a>
          .
        </p>
        <h2>1. Who we are</h2>
        <p>
          {site.name} (&quot;we&quot;, &quot;us&quot;) operates {site.url}. For privacy
          questions, contact {site.supportEmail}.
        </p>
        <h2>2. Data we collect</h2>
        <ul>
          <li>Account data: email address and password (hashed; we never store it in plain text).</li>
          <li>Usage data: tool runs, credit transactions, and timestamps.</li>
          <li>Content you upload: images and text you submit to tools, kept private to your account.</li>
          <li>Payment data: handled entirely by our payment provider (Creem); we never receive your card details.</li>
        </ul>
        <h2>3. How we use data</h2>
        <p>
          To provide the tools you request, maintain your credit balance, prevent abuse,
          and send service-related messages. We do not sell personal information.
        </p>
        <h2>4. Retention</h2>
        <p>
          Uploaded content is retained while your account is active so you can re-access
          results. Contact us to delete your account and associated content.
        </p>
        <h2>5. Your rights (GDPR/CCPA)</h2>
        <p>
          You may request access, correction, deletion, or portability of your personal
          data, and object to processing. California residents have the right to know and
          delete. Email {site.supportEmail} to exercise these rights.
        </p>
        <h2>6. Security</h2>
        <p>
          Passwords are hashed (bcrypt), sessions use signed HTTP-only cookies, and files
          are stored with per-user access control.
        </p>
        <h2>7. Changes</h2>
        <p>We will post any changes to this policy on this page.</p>
      </div>
    </div>
  );
}
