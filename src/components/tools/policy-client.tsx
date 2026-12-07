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

  function toggle(list: string[], set: (v: string[]) => void, id: string) {
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  async function run() {
    if (!companyName || jurisdictions.length === 0) {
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
          <Label>{t(`${ns}.company`)}</Label>
          <Input
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder={t(`${ns}.companyPh`)}
          />
        </div>
        <div className="space-y-2">
          <Label>{t(`${ns}.website`)}</Label>
          <Input
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            placeholder={t(`${ns}.websitePh`)}
          />
        </div>
        <div className="space-y-2">
          <Label>{t(`${ns}.contactEmail`)}</Label>
          <Input
            value={contactEmail}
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
              onClick={() => setSiteType(id)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                siteType === id
                  ? "border-primary bg-accent text-primary"
                  : "text-muted-foreground hover:border-primary/50",
              )}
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
                onClick={() => toggle(dataCollected, setDataCollected, id)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  dataCollected.includes(id)
                    ? "border-primary bg-accent text-primary"
                    : "text-muted-foreground hover:border-primary/50",
                )}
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
                onClick={() => toggle(jurisdictions, setJurisdictions, j)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  jurisdictions.includes(j)
                    ? "border-primary bg-accent text-primary"
                    : "text-muted-foreground hover:border-primary/50",
                )}
              >
                {j.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      <Button onClick={run} disabled={busy || !companyName} className="w-full">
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
            { title: "Privacy Policy", content: privacy },
            { title: "Terms of Service", content: terms },
          ].map(
            (doc) =>
              doc.content && (
                <div key={doc.title} className="rounded-xl border">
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
                            `${doc.title.toLowerCase().replace(/ /g, "-")}.md`,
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
