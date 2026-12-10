"use client";

import { useState } from "react";
import { Copy, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useI18n } from "@/lib/i18n/provider";
import { apiPost } from "@/lib/client-api";

const PLATFORM_IDS = [
  "instagram",
  "tiktok",
  "ad-headlines",
  "product-description",
  "hashtags",
] as const;

const TONE_IDS = ["friendly", "premium", "playful", "bold", "minimal"] as const;

interface CopyResponse {
  results: { platform: string; variants: { text: string }[] }[];
}

export function CopyClient() {
  const { t } = useI18n();
  const [productName, setProductName] = useState("");
  const [description, setDescription] = useState("");
  const [audience, setAudience] = useState("");
  const [tone, setTone] = useState("friendly");
  const [platforms, setPlatforms] = useState<string[]>(["instagram"]);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<CopyResponse["results"]>([]);

  function togglePlatform(id: string) {
    setPlatforms((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id],
    );
  }

  async function run() {
    if (!productName || !description || platforms.length === 0) {
      toast.error(t("tools.copy.client.fillError"));
      return;
    }
    setBusy(true);
    try {
      const data = await apiPost<CopyResponse>("/api/tools/copy", {
        productName,
        productDescription: description,
        audience,
        tone,
        platforms,
      });
      setResults(data.results);
    } catch {
      // handled
    } finally {
      setBusy(false);
    }
  }

  const ns = "tools.copy.client";

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="copy-product-name">{t(`${ns}.productName`)}</Label>
          <Input
            id="copy-product-name"
            value={productName}
            maxLength={200}
            onChange={(e) => setProductName(e.target.value)}
            placeholder={t(`${ns}.productNamePh`)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="copy-audience">{t(`${ns}.audience`)}</Label>
          <Input
            id="copy-audience"
            value={audience}
            maxLength={500}
            onChange={(e) => setAudience(e.target.value)}
            placeholder={t(`${ns}.audiencePh`)}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="copy-description">{t(`${ns}.description`)}</Label>
        <Textarea
          id="copy-description"
          value={description}
          maxLength={4000}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t(`${ns}.descriptionPh`)}
          className="min-h-24"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>{t(`${ns}.tone`)}</Label>
          <Select value={tone} onValueChange={setTone}>
            <SelectTrigger aria-label={t(`${ns}.tone`)}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TONE_IDS.map((id) => (
                <SelectItem key={id} value={id}>
                  {t(`${ns}.tones.${id}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>{t(`${ns}.formats`)}</Label>
          <div className="flex flex-wrap gap-2">
            {PLATFORM_IDS.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={platforms.includes(id)}
                onClick={() => togglePlatform(id)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  platforms.includes(id)
                    ? "border-primary bg-accent text-primary"
                    : "text-muted-foreground hover:border-primary/50"
                }`}
              >
                {t(`${ns}.platforms.${id}`)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <Button
        onClick={run}
        disabled={busy || !productName || !description || platforms.length === 0}
        className="w-full"
      >
        {busy ? (
          <>
            <LoaderCircle className="animate-spin" /> {t(`${ns}.running`)}
          </>
        ) : (
          t(`${ns}.button`)
        )}
      </Button>

      {results.map((group) => (
        <div key={group.platform} className="rounded-xl border p-4">
          <p className="mb-3 font-semibold">
            {t(`${ns}.platforms.${group.platform}`) !== group.platform
              ? t(`${ns}.platforms.${group.platform}`)
              : group.platform}
          </p>
          <div className="space-y-2">
            {group.variants.map((v, i) => (
              <div
                key={i}
                className="group flex items-start justify-between gap-3 rounded-lg border p-3 text-sm"
              >
                <p className="whitespace-pre-wrap">{v.text}</p>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t("common.copy")}
                  className="shrink-0 transition-opacity focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
                  onClick={() => {
                    void navigator.clipboard.writeText(v.text);
                    toast.success(t("common.copied"));
                  }}
                >
                  <Copy className="size-4" />
                </Button>
              </div>
            ))}
          </div>
          <Badge variant="secondary" className="mt-3">
            {t(`${ns}.variantsBadge`, { count: group.variants.length })}
          </Badge>
        </div>
      ))}
    </div>
  );
}
