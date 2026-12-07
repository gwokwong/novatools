import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, translator } from "@/lib/i18n/server";
import { site } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const tr = translator(locale);
  return { title: tr("legal.termsTitle") };
}

export default async function TermsPage() {
  const locale = await getLocale();
  const tr = translator(locale);
  const date = new Date().toLocaleDateString(
    locale === "zh" ? "zh-CN" : "en-US",
    { year: "numeric", month: "long", day: "numeric" },
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-3xl font-bold">{tr("legal.termsTitle")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {tr("legal.lastUpdated", { date })}
      </p>
      <div className="mt-8 space-y-6 text-sm leading-relaxed [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_p]:text-muted-foreground">
        <p>
          {tr("legal.templateNote")}{" "}
          <Link href="/privacy-policy-generator" className="text-primary hover:underline">
            {tr("legal.generatorLink")}
          </Link>
          .
        </p>
        {locale === "zh" && (
          <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-amber-600 dark:text-amber-400">
            以下模板正文为英文。正式使用前请替换占位符并译为你的业务语言，或使用
            <Link href="/privacy-policy-generator" className="mx-1 text-primary hover:underline">
              政策生成器
            </Link>
            生成中文版本。
          </p>
        )}
        <h2>1. Acceptance</h2>
        <p>
          By using {site.name} you agree to these terms. If you don&apos;t agree, don&apos;t
          use the service.
        </p>
        <h2>2. The service</h2>
        <p>
          {site.name} provides AI-powered tools (image processing, text analysis and
          generation, document drafting) billed via prepaid credits.
        </p>
        <h2>3. Credits &amp; payments</h2>
        <p>
          Credits are prepaid, non-transferable, and never expire. Tool failures are
          refunded automatically. Payments are processed by Creem; prices include
          applicable taxes where collected. Purchased credits are generally
          non-refundable except where required by law or where a tool materially fails.
        </p>
        <h2>4. Acceptable use</h2>
        <p>
          Don&apos;t upload content you have no right to use; don&apos;t use outputs to
          mislead people (including presenting AI detection estimates as proof); don&apos;t
          attempt to abuse, overload, or reverse-engineer the service.
        </p>
        <h2>5. AI outputs</h2>
        <p>
          AI-generated results may contain errors. Detection scores are probabilistic
          estimates, generated legal documents are drafts, and image outputs are your
          responsibility to review before use.
        </p>
        <h2>6. Liability</h2>
        <p>
          The service is provided &quot;as is&quot; without warranties. To the maximum
          extent permitted by law, our liability is limited to the amount you paid us in
          the 12 months preceding a claim.
        </p>
        <h2>7. Termination</h2>
        <p>
          We may suspend accounts that violate these terms. You may stop using the
          service at any time; remaining credits remain usable while the account exists.
        </p>
        <h2>8. Governing law</h2>
        <p>[YOUR STATE / COUNTRY]</p>
        <h2>9. Contact</h2>
        <p>{site.supportEmail}</p>
      </div>
    </div>
  );
}
