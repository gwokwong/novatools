"use client";

import { useState } from "react";
import { Copy, Download, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiPost, downloadText } from "@/lib/client-api";
import { cn } from "@/lib/utils";

const SITE_TYPES = [
  { id: "website", name: "Website / landing page" },
  { id: "saas", name: "SaaS / web app" },
  { id: "ecommerce", name: "E-commerce store" },
  { id: "mobile-app", name: "Mobile app" },
  { id: "blog", name: "Blog / content site" },
];

const DATA_OPTIONS = [
  { id: "analytics", name: "Analytics" },
  { id: "cookies", name: "Cookies / tracking" },
  { id: "payment", name: "Payments (3rd party)" },
  { id: "account", name: "User accounts" },
  { id: "marketing", name: "Marketing emails" },
];

export function PolicyClient() {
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
      toast.error("Company name and at least one jurisdiction are required");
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

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label>Company / site name *</Label>
          <Input
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Acme Inc."
          />
        </div>
        <div className="space-y-2">
          <Label>Website</Label>
          <Input
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            placeholder="https://example.com"
          />
        </div>
        <div className="space-y-2">
          <Label>Contact email</Label>
          <Input
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="legal@example.com"
            type="email"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Business type</Label>
        <div className="flex flex-wrap gap-2">
          {SITE_TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSiteType(t.id)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                siteType === t.id
                  ? "border-primary bg-accent text-primary"
                  : "text-muted-foreground hover:border-primary/50",
              )}
            >
              {t.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Data you collect</Label>
          <div className="flex flex-wrap gap-2">
            {DATA_OPTIONS.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => toggle(dataCollected, setDataCollected, d.id)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  dataCollected.includes(d.id)
                    ? "border-primary bg-accent text-primary"
                    : "text-muted-foreground hover:border-primary/50",
                )}
              >
                {d.name}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <Label>Jurisdictions *</Label>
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
            <LoaderCircle className="animate-spin" /> Drafting documents…
          </>
        ) : (
          "Generate Privacy Policy + Terms (5 credits)"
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
                          toast.success("Copied");
                        }}
                      >
                        <Copy className="size-4" /> Copy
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
          <p className="text-xs text-muted-foreground">
            These drafts are a starting point, not legal advice. Have a lawyer review
            before publishing, especially if you process sensitive data.
          </p>
        </div>
      )}
    </div>
  );
}
