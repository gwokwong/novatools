import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "@/components/shared/localized-link";
import { getLocale, translator } from "@/lib/i18n/server";
import { legalUpdatedDate, site } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const tr = translator(locale);
  return pageMetadata("/terms-of-service", locale, tr("legal.termsTitle"), tr("legal.termsTitle") + " — " + site.name);
}

export default async function TermsPage() {
  const locale = await getLocale();
  const tr = translator(locale);
  const date = legalUpdatedDate(locale);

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
        {locale === "zh" ? (
          <>
            <h2>1. 条款接受</h2>
            <p>使用 {site.name} 即表示同意这些条款。不同意时，请勿使用本服务。</p>
            <h2>2. 服务内容</h2>
            <p>{site.name} 提供图片处理、文字分析与生成、文档起草等 AI 工具，通过预付积分计费。</p>
            <h2>3. 积分与支付</h2>
            <p>积分为预付、不可转让且不过期，工具技术性失败会自动退款。支付由 Creem 处理，适用税费和最终金额在结账时显示。除法律要求或工具实质性故障外，已购买积分通常不予退款。</p>
            <h2>4. 可接受的使用方式</h2>
            <p>不得上传无权使用的内容；不得利用输出误导他人，包括把 AI 检测估算当作证明；不得滥用、过载或逆向分析本服务。</p>
            <h2>5. AI 输出</h2>
            <p>AI 结果可能包含错误。检测分数是概率估算，法律文档为草稿，图片结果须由你在使用前审阅。</p>
            <h2>6. 责任限制</h2>
            <p>服务按现状提供，不作保证。在法律允许的最大范围内，我们的责任限于索赔前 12 个月你向我们支付的金额。</p>
            <h2>7. 终止</h2>
            <p>违反条款的账号可能被暂停。你可以随时停止使用；账号存在期间，剩余积分仍可使用。</p>
            <h2>8. 适用法律</h2>
            <p>[填写实际适用的州 / 国家或地区]</p>
            <h2>9. 联系方式</h2>
            <p>{site.supportEmail}</p>
          </>
        ) : (
          <>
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
          refunded automatically. Payments are processed by Creem; applicable taxes
          and the final total are displayed at checkout. Purchased credits are generally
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
          </>
        )}
      </div>
    </div>
  );
}
