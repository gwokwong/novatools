import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "@/components/shared/localized-link";
import { getLocale, translator } from "@/lib/i18n/server";
import { legalUpdatedDate, site } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const tr = translator(locale);
  return pageMetadata("/privacy-policy", locale, tr("legal.privacyTitle"), tr("legal.privacyTitle") + " — " + site.name);
}

export default async function PrivacyPolicyPage() {
  const locale = await getLocale();
  const tr = translator(locale);
  // A fixed date: the wording changed on this day, not on the day of reading.
  const date = legalUpdatedDate(locale);

  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-3xl font-bold">{tr("legal.privacyTitle")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {tr("legal.lastUpdated", { date })}
      </p>
      <div className="mt-8 space-y-6 text-sm leading-relaxed [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_p]:text-muted-foreground [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5 [&_ul]:text-muted-foreground">
        <p>
          {tr("legal.templateNote")}{" "}
          <Link href="/privacy-policy-generator" className="text-primary hover:underline">
            {tr("legal.generatorLink")}
          </Link>
          .
        </p>
        {locale === "zh" ? (
          <>
            <h2>1. 关于我们</h2>
            <p>{site.name} 运营 {site.url}。隐私相关问题请联系 {site.supportEmail}。</p>
            <h2>2. 收集的数据</h2>
            <ul>
              <li>账号数据：邮箱地址和经哈希处理的密码，不保存明文密码。</li>
              <li>使用数据：工具调用、积分交易、生成结果和时间记录。已完成的付费同步工具结果保存到账号，供工作台重新下载。</li>
              <li>上传内容：你提交给工具的图片和文字。内容归属你的账号，仅向第 4 节说明的 AI 服务商提供处理所需内容。</li>
              <li>支付数据：由支付服务商 Creem 处理，我们不接收银行卡信息。</li>
            </ul>
            <h2>3. 数据用途</h2>
            <p>用于提供所请求的工具、维护积分余额、防止滥用，以及发送服务相关消息。我们不出售个人信息。</p>
            <h2>4. AI 处理与第三方服务</h2>
            <p>工具会把提交的内容发送给第三方 AI 服务商。文字、图片、简历和业务信息由配置的文本或视觉模型服务商处理；抠图与头像生成还会向 Replicate 提交图片。服务商按各自条款和隐私政策处理数据，请勿提交你无权提供的内容。</p>
            <p>头像参考照片可能包含你的面部信息，仅用于生成你请求的头像，不用于训练面部模型。</p>
            <p>验证邮件通过 Resend 发送，我们向其提供收件邮箱及验证链接。验证令牌在数据库中仅保存哈希，24 小时后过期。</p>
            <h2>5. 保留期限</h2>
            <p>账号有效期间保留上传内容，以便再次访问结果。需要删除账号及相关内容时，请联系我们。</p>
            <h2>6. 你的权利（GDPR / CCPA）</h2>
            <p>你可以申请访问、更正、删除或导出个人数据，以及反对相关处理。加州居民享有知情与删除权。如需行使权利，请联系 {site.supportEmail}。</p>
            <h2>7. 安全措施</h2>
            <p>密码使用 bcrypt 哈希；会话使用签名的 HTTP-only Cookie；文件按账号实施访问控制。</p>
            <h2>8. 政策更新</h2>
            <p>本政策的修改会发布在本页面。</p>
          </>
        ) : (
          <>
        <h2>1. Who we are</h2>
        <p>
          {site.name} (&quot;we&quot;, &quot;us&quot;) operates {site.url}. For privacy
          questions, contact {site.supportEmail}.
        </p>
        <h2>2. Data we collect</h2>
        <ul>
          <li>Account data: email address and password (hashed; we never store it in plain text).</li>
          <li>Usage data: tool runs, credit transactions, generated results, and timestamps. Completed paid synchronous results are saved to your account for download from the dashboard.</li>
          <li>
            Content you upload: images and text you submit to tools. It is private to
            your account and is shared only with the AI providers described in section 4.
          </li>
          <li>Payment data: handled entirely by our payment provider (Creem); we never receive your card details.</li>
        </ul>
        <h2>3. How we use data</h2>
        <p>
          To provide the tools you request, maintain your credit balance, prevent abuse,
          and send service-related messages. We do not sell personal information.
        </p>
        <h2>4. AI processing and third-party providers</h2>
        <p>
          Tools produce results by sending what you submit to third-party AI providers.
          Text, images, resume details and business information go to the operator of the
          configured text and vision model endpoint; images also go to Replicate for
          background removal and headshot generation. Their processing is governed by
          their own terms and privacy policies, so do not submit content you are not
          entitled to share with them.
        </p>
        <p>
          Headshot reference photos can show your face. They are used only to generate
          the headshots you request; no face model is trained from them.
        </p>
        <p>Verification emails are sent through Resend, which receives your email address and verification link. Only a hash of the verification token is stored in our database; the link expires after 24 hours.</p>
        <h2>5. Retention</h2>
        <p>
          Uploaded content is retained while your account is active so you can re-access
          results. Contact us to delete your account and associated content.
        </p>
        <h2>6. Your rights (GDPR/CCPA)</h2>
        <p>
          You may request access, correction, deletion, or portability of your personal
          data, and object to processing. California residents have the right to know and
          delete. Email {site.supportEmail} to exercise these rights.
        </p>
        <h2>7. Security</h2>
        <p>
          Passwords are hashed (bcrypt), sessions use signed HTTP-only cookies, and files
          are stored with per-user access control.
        </p>
        <h2>8. Changes</h2>
        <p>We will post any changes to this policy on this page.</p>
          </>
        )}
      </div>
    </div>
  );
}
