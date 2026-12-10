"use client";

import { useEffect, useState } from "react";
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
import { apiGet, apiPost, downloadDataUrl, fetchAsDataUrl } from "@/lib/client-api";
import { parseServerDate } from "@/lib/utils";

type JobState = "queued" | "training" | "generating" | "succeeded" | "failed";

interface Job {
  id: string;
  status: JobState;
  images: string[];
  error: string | null;
  updatedAt: string;
}

interface JobResponse {
  jobId: string;
  status: string;
}

interface JobStatus {
  job: Job;
  progress?: { generated: number; total: number };
}

const POLL_MS = 15_000;
/** A finished job is only brought back shortly after it completed. */
const RESTORE_WINDOW_MS = 60 * 60_000;

export function HeadshotClient() {
  const { t } = useI18n();
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [style, setStyle] = useState("corporate");
  const [busy, setBusy] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [phase, setPhase] = useState<JobState | null>(null);
  const [progress, setProgress] = useState({ generated: 0, total: 8 });
  const [results, setResults] = useState<string[]>([]);
  const [restored, setRestored] = useState(false);
  const [restoring, setRestoring] = useState(true);
  const running = jobId !== null || phase === "generating" || phase === "training";

  // Bring back the latest job when the page loads: the server keeps
  // generating after a reload or a closed tab, and the results of a paid job
  // must not be stranded there.
  useEffect(() => {
    let stopped = false;
    apiGet<{ jobs: Job[] }>("/api/tools/headshot")
      .then(({ jobs }) => {
        if (stopped) return;
        const job = jobs[0];
        if (job?.status === "generating") {
          setPhase("generating");
          setRestored(true);
          setResults(job.images);
          setProgress({ generated: job.images.length, total: 8 });
          setJobId(job.id);
        } else if (
          job?.status === "succeeded" &&
          Date.now() - parseServerDate(job.updatedAt) < RESTORE_WINDOW_MS
        ) {
          setRestored(true);
          setResults(job.images);
        }
      })
      .catch(() => {
        // Not signed in, or the API is unavailable: nothing to restore.
      })
      .finally(() => {
        if (!stopped) setRestoring(false);
      });
    return () => { stopped = true; };
  }, []);

  // Follows the active job until it settles. One effect serves a job that was
  // just started and one restored on load.
  useEffect(() => {
    if (!jobId) return;
    let stopped = false;
    async function check() {
      try {
        const { job, progress } = await apiGet<JobStatus>(`/api/tools/headshot/${jobId}`);
        if (stopped) return;
        setPhase(job.status);
        setResults(job.images);
        if (progress) setProgress(progress);
        if (job.status === "succeeded" || job.status === "failed") {
          // Drop the id as well as stopping the timer, so a re-run of this
          // effect cannot announce the same outcome twice.
          stopped = true;
          clearInterval(timer);
          setJobId(null);
          if (job.status === "succeeded") {
            toast.success(t("tools.headshot.client.doneToast", { count: job.images.length }));
          } else {
            toast.error(job.error ?? t("tools.headshot.client.failedToast"));
          }
        }
      } catch {
        // transient poll errors are fine
      }
    }
    const timer = setInterval(() => void check(), POLL_MS);
    void check();
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [jobId, t]);

  async function start() {
    if (images.length < 1) {
      toast.error(t("tools.headshot.client.needMore"));
      return;
    }
    setBusy(true);
    setRestored(false);
    setResults([]);
    try {
      const data = await apiPost<JobResponse>("/api/tools/headshot", {
        images: images.map((img) => ({
          base64: img.base64.split(",")[1] ?? "",
          mimeType: img.file.type,
        })),
        style,
      });
      setProgress({ generated: 0, total: 8 });
      setPhase("generating");
      setJobId(data.jobId); // hands over to the polling effect
      toast.info(t("tools.headshot.client.startedGenerating"));
    } catch {
      // handled
    } finally {
      setBusy(false);
    }
  }

  async function download(url: string, index: number) {
    try {
      downloadDataUrl(await fetchAsDataUrl(url), `headshot-${index}.png`);
    } catch {
      toast.error(t("toasts.networkError"));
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
          <Select value={style} onValueChange={setStyle} disabled={busy || running}>
            <SelectTrigger aria-label={t(`${ns}.style`)}>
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
        disabled={busy || running}
        multiple
        maxFiles={12}
        onFiles={setImages}
        label={t(`${ns}.uploadLabel`)}
        hint={t(`${ns}.uploadHint`)}
      />

      <Button onClick={start} disabled={restoring || busy || images.length < 1 || running} className="w-full">
        {busy ? (
          <>
            <LoaderCircle className="animate-spin" /> {t(`${ns}.starting`)}
          </>
        ) : (
          t(`${ns}.button`)
        )}
      </Button>

      {running && (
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
        <div className="space-y-3">
          {restored && (
            <p className="text-xs text-muted-foreground">{t(`${ns}.restoredNote`)}</p>
          )}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {results.map((url, i) => (
              <div key={url} className="group relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt={`headshot ${i + 1}`}
                  className="aspect-square w-full rounded-lg border object-cover"
                />
                <Button
                  variant="secondary"
                  size="icon"
                  aria-label={`${t("common.download")} headshot ${i + 1}`}
                  className="absolute right-2 top-2 transition-opacity focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
                  onClick={() => void download(url, i + 1)}
                >
                  <Download className="size-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
