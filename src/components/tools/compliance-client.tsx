"use client";

import { useState } from "react";
import { Download, LoaderCircle, ShieldCheck, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { UploadZone, type UploadedImage } from "@/components/shared/upload-zone";
import { useI18n } from "@/lib/i18n/provider";
import {
  apiPost,
  dataUrlToBase64,
  downloadDataUrl,
  fetchAsDataUrl,
  mimeTypeFromDataUrl,
} from "@/lib/client-api";

const MARKETPLACES = [
  { id: "amazon", name: "Amazon" },
  { id: "ebay", name: "eBay" },
  { id: "etsy", name: "Etsy" },
  { id: "shopify", name: "Shopify" },
];

interface ComplianceResult {
  score: number;
  verdict: "pass" | "warning" | "fail";
  issues: { rule: string; severity: string; message: string }[];
  summary: string;
}

export function ComplianceClient() {
  const { t } = useI18n();
  const [image, setImage] = useState<UploadedImage | null>(null);
  const [marketplace, setMarketplace] = useState("amazon");
  const [analysis, setAnalysis] = useState<ComplianceResult | null>(null);
  const [fixedDataUrl, setFixedDataUrl] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [fixing, setFixing] = useState(false);

  function handleFiles(files: UploadedImage[]) {
    setImage(files[0] ?? null);
    setAnalysis(null);
    setFixedDataUrl(null);
  }

  async function analyze() {
    if (!image) return;
    setAnalyzing(true);
    try {
      const data = await apiPost<{ result: ComplianceResult }>(
        "/api/tools/compliance",
        {
          imageBase64: dataUrlToBase64(image.base64),
          mimeType: mimeTypeFromDataUrl(image.base64),
          marketplace,
        },
      );
      setAnalysis(data.result);
    } catch {
      // handled
    } finally {
      setAnalyzing(false);
    }
  }

  async function fix() {
    if (!image) return;
    setFixing(true);
    try {
      const data = await apiPost<{ imageUrl: string }>("/api/tools/compliance", {
        imageBase64: dataUrlToBase64(image.base64),
        mimeType: mimeTypeFromDataUrl(image.base64),
        marketplace,
      }, "PUT");
      setFixedDataUrl(await fetchAsDataUrl(data.imageUrl));
      toast.success(t("tools.compliance.client.fixedToast"));
    } catch {
      // handled
    } finally {
      setFixing(false);
    }
  }

  const verdictColor =
    analysis?.verdict === "pass"
      ? "success"
      : analysis?.verdict === "warning"
        ? "warning"
        : "destructive";

  const c = t; // shorthand for the nested namespace
  const ns = "tools.compliance.client";

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label>{c(`${ns}.marketplace`)}</Label>
          <Select value={marketplace} onValueChange={setMarketplace}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MARKETPLACES.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <UploadZone
        onFiles={handleFiles}
        label={c(`${ns}.uploadLabel`)}
        hint={c(`${ns}.uploadHint`)}
      />

      <Button onClick={analyze} disabled={!image || analyzing} className="w-full">
        {analyzing ? (
          <>
            <LoaderCircle className="animate-spin" /> {c(`${ns}.checking`)}
          </>
        ) : (
          c(`${ns}.check`)
        )}
      </Button>

      {analysis && (
        <div className="space-y-4 rounded-xl border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-5 text-primary" />
              <span className="font-semibold">{c(`${ns}.score`)}</span>
              <Badge variant={verdictColor}>{analysis.verdict}</Badge>
            </div>
            <span className="text-2xl font-bold">{analysis.score}/100</span>
          </div>
          <Progress value={analysis.score} />
          {analysis.summary && (
            <p className="text-sm text-muted-foreground">{analysis.summary}</p>
          )}
          {analysis.issues.length > 0 && (
            <ul className="space-y-2">
              {analysis.issues.map((issue, i) => (
                <li key={i} className="rounded-lg border p-3 text-sm">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        issue.severity === "high"
                          ? "destructive"
                          : issue.severity === "medium"
                            ? "warning"
                            : "secondary"
                      }
                    >
                      {issue.severity}
                    </Badge>
                    <span className="font-medium">{issue.rule}</span>
                  </div>
                  <p className="mt-1 text-muted-foreground">{issue.message}</p>
                </li>
              ))}
            </ul>
          )}
          <Button variant="outline" className="w-full" onClick={fix} disabled={fixing}>
            {fixing ? (
              <>
                <LoaderCircle className="animate-spin" /> {c(`${ns}.fixing`)}
              </>
            ) : (
              <>
                <Wand2 className="size-4" />{" "}
                {c(`${ns}.autoFix`, { marketplace })}
              </>
            )}
          </Button>
        </div>
      )}

      {fixedDataUrl && (
        <div className="flex flex-col items-center gap-3 rounded-xl border p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={fixedDataUrl}
            alt="fixed product image"
            className="max-h-80 rounded-lg border object-contain"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => downloadDataUrl(fixedDataUrl, `${marketplace}-ready.jpg`)}
          >
            <Download className="size-4" />{" "}
            {c(`${ns}.downloadFixed`, { marketplace })}
          </Button>
        </div>
      )}
    </div>
  );
}
