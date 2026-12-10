"use client";

import { useMemo, useState } from "react";
import { Copy, Download, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useI18n } from "@/lib/i18n/provider";
import { apiPost, downloadText } from "@/lib/client-api";
import { countWords } from "@/lib/utils";

const TONE_IDS = ["neutral", "casual", "professional", "academic"] as const;

export function HumanizeClient() {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const [tone, setTone] = useState("neutral");
  const [busy, setBusy] = useState(false);
  const [rewritten, setRewritten] = useState<string | null>(null);

  const cost = useMemo(() => Math.max(2, Math.ceil(countWords(text) / 1000) * 2), [text]);

  async function run() {
    if (!text.trim()) return;
    setBusy(true);
    try {
      const data = await apiPost<{ rewritten: string }>("/api/tools/humanize", {
        text,
        tone,
      });
      setRewritten(data.rewritten);
    } catch {
      // handled
    } finally {
      setBusy(false);
    }
  }

  const ns = "tools.humanize.client";

  return (
    <div className="space-y-4">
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
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label>{t(`${ns}.original`)}</Label>
          <Textarea
            value={text}
            maxLength={60000}
            aria-label={t(`${ns}.original`)}
            onChange={(e) => setText(e.target.value)}
            placeholder={t(`${ns}.placeholderIn`)}
            className="min-h-64"
          />
        </div>
        <div className="space-y-2">
          <Label>{t(`${ns}.output`)}</Label>
          <Textarea
            value={rewritten ?? ""}
            aria-label={t(`${ns}.output`)}
            onChange={(e) => setRewritten(e.target.value)}
            placeholder={t(`${ns}.placeholderOut`)}
            className="min-h-64"
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {t(`${ns}.costLine`, { words: countWords(text).toLocaleString("en-US"), cost })}
        </p>
        <div className="flex gap-2">
          {rewritten && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  void navigator.clipboard.writeText(rewritten);
                  toast.success(t("common.copied"));
                }}
              >
                <Copy className="size-4" /> {t("common.copy")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadText(rewritten, "humanized.txt")}
              >
                <Download className="size-4" /> {t("common.download")}
              </Button>
            </>
          )}
          <Button onClick={run} disabled={!text.trim() || busy}>
            {busy ? (
              <>
                <LoaderCircle className="animate-spin" /> {t(`${ns}.running`)}
              </>
            ) : (
              t(`${ns}.button`)
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
