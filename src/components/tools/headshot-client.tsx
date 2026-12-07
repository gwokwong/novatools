"use client";

import { useEffect, useRef, useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import { apiGet, apiPost, fetchAsDataUrl } from "@/lib/client-api";

interface JobResponse {
  jobId: string;
  status: string;
}

interface JobStatus {
  job: {
    id: string;
    status: "queued" | "training" | "generating" | "succeeded" | "failed";
    images: string[];
    error: string | null;
  };
  progress?: { generated: number; total: number };
}

export function HeadshotClient() {
  const { t } = useI18n();
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [style, setStyle] = useState("corporate");
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<JobStatus["job"]["status"] | null>(null);
  const [progress, setProgress] = useState({ generated: 0, total: 8 });
  const [results, setResults] = useState<string[]>([]);
  const [jobId, setJobId] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  async function start() {
    if (images.length < 4) {
      toast.error(t("tools.headshot.client.needMore"));
      return;
    }
    setBusy(true);
    setResults([]);
    try {
      const data = await apiPost<JobResponse>("/api/tools/headshot", {
        images: images.map((img) => ({
          base64: img.base64.split(",")[1] ?? "",
          mimeType: img.file.type,
        })),
        style,
      });
      setJobId(data.jobId);
      setPhase(data.status as JobStatus["job"]["status"]);
      setProgress({ generated: 0, total: 8 });
      toast.info(
        data.status === "training"
          ? t("tools.headshot.client.startedTraining")
          : t("tools.headshot.client.startedGenerating"),
      );
      poll(data.jobId);
      timerRef.current = setInterval(() => poll(data.jobId), 15_000);
    } catch {
      // handled
    } finally {
      setBusy(false);
    }
  }

  async function poll(id: string) {
    try {
      const data = await apiGet<JobStatus>(`/api/tools/headshot/${id}`);
      const { job } = data;
      setPhase(job.status);
      setResults(job.images);
      if (data.progress) setProgress(data.progress);
      if (job.status === "succeeded" || job.status === "failed") {
        if (timerRef.current) clearInterval(timerRef.current);
        if (job.status === "succeeded") {
          toast.success(
            t("tools.headshot.client.doneToast", { count: job.images.length }),
          );
        } else {
          toast.error(job.error ?? t("tools.headshot.client.failedToast"));
        }
      }
    } catch {
      // transient poll errors are fine
    }
  }

  const ns = "tools.headshot.client";
  const styleNames: Record<string, string> = {
    corporate: t(`${ns}.styles.corporate`),
    creative: t(`${ns}.styles.creative`),
    outdoor: t(`${ns}.styles.outdoor`),
  };

  const statusLabel =
    phase === "training"
      ? t(`${ns}.trainingStatus`)
      : phase === "generating"
        ? t(`${ns}.generatingStatus`, {
            generated: progress.generated,
            total: progress.total,
          })
        : phase;

  return (
    <div className="space-y-6">
      <div className="rounded-lg border bg-accent/50 p-4 text-sm">
        <p className="font-medium">{t(`${ns}.howTitle`)}</p>
        <p className="mt-1 text-muted-foreground">{t(`${ns}.howBody`)}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label>{t(`${ns}.style`)}</Label>
          <Select value={style} onValueChange={setStyle}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(styleNames).map(([id, name]) => (
                <SelectItem key={id} value={id}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <UploadZone
        multiple
        maxFiles={12}
        onFiles={(files) => {
          setImages(files);
          if (files.length > 0 && files.length < 4) {
            toast.warning(
              t(`${ns}.tooFew`, { count: files.length }),
            );
          }
        }}
        label={t(`${ns}.uploadLabel`)}
        hint={t(`${ns}.uploadHint`)}
      />

      <Button onClick={start} disabled={busy || images.length < 4} className="w-full">
        {busy ? (
          <>
            <LoaderCircle className="animate-spin" /> {t(`${ns}.starting`)}
          </>
        ) : (
          t(`${ns}.button`)
        )}
      </Button>

      {phase && phase !== "succeeded" && phase !== "failed" && (
        <div className="space-y-2 rounded-xl border p-4">
          <p className="flex items-center gap-2 text-sm font-medium">
            <LoaderCircle className="size-4 animate-spin text-primary" />
            {statusLabel}
          </p>
          <Progress value={(progress.generated / progress.total) * 100} />
          {jobId && (
            <p className="text-xs text-muted-foreground">
              {t(`${ns}.jobLabel`, { jobId })}
            </p>
          )}
        </div>
      )}

      {results.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {results.map((url, i) => (
            <div key={i} className="group relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`headshot ${i + 1}`}
                className="aspect-square w-full rounded-lg border object-cover"
              />
              <Button
                variant="secondary"
                size="icon"
                className="absolute right-2 top-2 opacity-0 transition-opacity group-hover:opacity-100"
                onClick={async () => {
                  const dataUrl = await fetchAsDataUrl(url);
                  const a = document.createElement("a");
                  a.href = dataUrl;
                  a.download = `headshot-${i + 1}.png`;
                  a.click();
                }}
              >
                <Download className="size-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
