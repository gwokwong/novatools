"use client";

import { useState } from "react";
import { Copy, Download, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n/provider";
import { apiPost, downloadText } from "@/lib/client-api";
import { cn } from "@/lib/utils";

const SITE_TYPE_IDS = ["website", "saas", "ecommerce", "mobile-app", "blog"] as const;
const DATA_IDS = ["analytics", "cookies", "payment", "account", "marketing"] as const;
/** Mirrors the API's field limits, so overshooting fails in the form rather than on the server. */
const MAX_LENGTH = { company: 200, website: 300, email: 200 };

const chip = (on: boolean) =>
  cn(
    "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
    on ? "border-primary bg-accent text-primary" : "text-muted-foreground hover:border-primary/50",
  );

export function PolicyClient() {
  const { t } = useI18n();
  const [companyName, setCompanyName] = useState("");
  const [website, setWebsite] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [siteType, setSiteType] = useState("saas");
  const [dataCollected, setDataCollected] = useState<string[]>(["analytics", "cookies"]);
  const [jurisdictions, setJurisdictions] = useState<string[]>(["gdpr"]);
  const [busy, setBusy] = useState(false);
  const [privacy, setPrivacy] = useState<string | null>(null);
  const [terms, setTerms] = useState<string | null>(null);

  // The API needs all three; checking here keeps its field-level error text
  // from ever reaching the user.
  const ready = Boolean(companyName.trim()) && dataCollected.length > 0 && jurisdictions.length > 0;

  function toggle(list: string[], set: (v: string[]) => void, id: string) {
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  async function run() {
    if (!ready) {
      toast.error(t("tools.policy.client.fillError"));
      return;
    }
    setBusy(true);
    try {
      const data = await apiPost<{
        privacyPolicy: string;
        termsOfService: string;
      }>("/api/tools/policy", {
        companyName,
        website,
        contactEmail,
        siteType,
        dataCollected,
        jurisdictions,
      });
      setPrivacy(data.privacyPolicy);
      setTerms(data.termsOfService);
    } catch {
      // handled
    } finally {
      setBusy(false);
    }
  }

  const ns = "tools.policy.client";

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="policy-company">{t(`${ns}.company`)}</Label>
          <Input
            id="policy-company"
            value={companyName}
            maxLength={MAX_LENGTH.company}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder={t(`${ns}.companyPh`)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="policy-website">{t(`${ns}.website`)}</Label>
          <Input
            id="policy-website"
            value={website}
            maxLength={MAX_LENGTH.website}
            onChange={(e) => setWebsite(e.target.value)}
            placeholder={t(`${ns}.websitePh`)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="policy-email">{t(`${ns}.contactEmail`)}</Label>
          <Input
            id="policy-email"
            value={contactEmail}
            maxLength={MAX_LENGTH.email}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder={t(`${ns}.contactEmailPh`)}
            type="email"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>{t(`${ns}.siteType`)}</Label>
        <div className="flex flex-wrap gap-2">
          {SITE_TYPE_IDS.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={siteType === id}
              onClick={() => setSiteType(id)}
              className={chip(siteType === id)}
            >
              {t(`${ns}.siteTypes.${id}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>{t(`${ns}.dataCollect`)}</Label>
          <div className="flex flex-wrap gap-2">
            {DATA_IDS.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={dataCollected.includes(id)}
                onClick={() => toggle(dataCollected, setDataCollected, id)}
                className={chip(dataCollected.includes(id))}
              >
                {t(`${ns}.dataOptions.${id}`)}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <Label>{t(`${ns}.jurisdictions`)}</Label>
          <div className="flex flex-wrap gap-2">
            {["gdpr", "ccpa"].map((j) => (
              <button
                key={j}
                type="button"
                aria-pressed={jurisdictions.includes(j)}
                onClick={() => toggle(jurisdictions, setJurisdictions, j)}
                className={chip(jurisdictions.includes(j))}
              >
                {j.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      <Button onClick={run} disabled={busy || !ready} className="w-full">
        {busy ? (
          <>
            <LoaderCircle className="animate-spin" /> {t(`${ns}.running`)}
          </>
        ) : (
          t(`${ns}.button`)
        )}
      </Button>

      {(privacy || terms) && (
        <div className="space-y-4">
          {[
            // ASCII file names regardless of the display language.
            { slug: "privacy-policy", title: t("legal.privacyTitle"), content: privacy },
            { slug: "terms-of-service", title: t("legal.termsTitle"), content: terms },
          ].map(
            (doc) =>
              doc.content && (
                <div key={doc.slug} className="rounded-xl border">
                  <div className="flex items-center justify-between border-b p-3">
                    <p className="font-semibold">{doc.title}</p>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          void navigator.clipboard.writeText(doc.content!);
                          toast.success(t("common.copied"));
                        }}
                      >
                        <Copy className="size-4" /> {t("common.copy")}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          downloadText(
                            doc.content!,
                            `${doc.slug}.md`,
                            "text/markdown",
                          )
                        }
                      >
                        <Download className="size-4" /> .md
                      </Button>
                    </div>
                  </div>
                  <pre className="max-h-96 overflow-y-auto whitespace-pre-wrap p-4 text-sm">
                    {doc.content}
                  </pre>
                </div>
              ),
          )}
          <p className="text-xs text-muted-foreground">{t(`${ns}.disclaimer`)}</p>
        </div>
      )}
    </div>
  );
}
