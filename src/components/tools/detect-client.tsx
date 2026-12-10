"use client";

import { useMemo, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { useI18n } from "@/lib/i18n/provider";
import { apiPost } from "@/lib/client-api";
import { countWords } from "@/lib/utils";

interface DetectResponse {
  result: {
    score: number;
    verdict: "human" | "mixed" | "likely-ai";
    sentences: { text: string; aiProbability: number }[];
    notes: string;
  };
}

function sentenceColor(p: number) {
  if (p >= 70) return "bg-red-100 text-red-900";
  if (p >= 40) return "bg-amber-100 text-amber-900";
  return "bg-emerald-100 text-emerald-900";
}

export function DetectClient() {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<DetectResponse["result"] | null>(null);

  const cost = useMemo(() => Math.max(1, Math.ceil(countWords(text) / 1000)), [text]);

  async function run() {
    if (!text.trim()) return;
    setBusy(true);
    try {
      const data = await apiPost<DetectResponse>("/api/tools/detect", { text });
      setResult(data.result);
    } catch {
      // handled
    } finally {
      setBusy(false);
    }
  }

  const ns = "tools.detect.client";
  const verdictLabel =
    result?.verdict === "likely-ai"
      ? t(`${ns}.verdictAi`)
      : result?.verdict === "mixed"
        ? t(`${ns}.verdictMixed`)
        : t(`${ns}.verdictHuman`);

  return (
    <div className="space-y-4">
      <Textarea
        value={text}
        maxLength={60000}
        aria-label={t("tools.detect.name")}
        onChange={(e) => setText(e.target.value)}
        placeholder={t(`${ns}.placeholder`)}
        className="min-h-48"
      />
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {t(`${ns}.costLine`, {
            words: countWords(text).toLocaleString("en-US"),
            cost,
            plural: cost > 1 ? "s" : "",
          })}
        </p>
        <Button onClick={run} disabled={!text.trim() || busy}>
          {busy ? <LoaderCircle className="animate-spin" /> : t(`${ns}.analyze`)}
        </Button>
      </div>

      {result && (
        <div className="space-y-4 rounded-xl border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge
              variant={
                result.verdict === "likely-ai"
                  ? "destructive"
                  : result.verdict === "mixed"
                    ? "warning"
                    : "success"
              }
            >
              {verdictLabel}
            </Badge>
            <span className="text-2xl font-bold">
              {result.score}
              {t(`${ns}.aiLikelihood`)}
            </span>
          </div>
          <Progress value={result.score} />
          {result.notes && (
            <p className="text-sm text-muted-foreground">{result.notes}</p>
          )}
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t(`${ns}.sentenceLevel`)}
            </p>
            <p className="text-sm leading-8">
              {result.sentences.map((s, i) => (
                <span
                  key={i}
                  title={`${s.aiProbability}%`}
                  className={`mx-0.5 rounded px-1 py-0.5 ${sentenceColor(s.aiProbability)}`}
                >
                  {s.text}
                </span>
              ))}
            </p>
            <div className="mt-2 flex gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <span className="inline-block size-3 rounded bg-emerald-200" />{" "}
                {t(`${ns}.legendHuman`)}
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block size-3 rounded bg-amber-200" />{" "}
                {t(`${ns}.legendMixed`)}
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block size-3 rounded bg-red-200" />{" "}
                {t(`${ns}.legendAi`)}
              </span>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">{t(`${ns}.disclaimer`)}</p>
        </div>
      )}
    </div>
  );
}
