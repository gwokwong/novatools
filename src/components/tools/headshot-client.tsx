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
import { apiGet, apiPost, fetchAsDataUrl } from "@/lib/client-api";

const STYLES = [
  { id: "corporate", name: "Corporate (suit, studio)" },
  { id: "creative", name: "Creative (casual, color backdrop)" },
  { id: "outdoor", name: "Outdoor (golden hour)" },
];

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
      toast.error("Upload at least 4 photos (ideally 6-10)");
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
          ? "Training started — this usually takes 15-20 minutes. You can leave this page and come back."
          : "Generating headshots…",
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
          toast.success(`Done! ${job.images.length} headshots generated.`);
        } else {
          toast.error(job.error ?? "Headshot generation failed — credits refunded.");
        }
      }
    } catch {
      // transient poll errors are fine
    }
  }

  const statusLabel =
    phase === "training"
      ? "Training your AI model (15-20 min)…"
      : phase === "generating"
        ? `Generating headshots (${progress.generated}/${progress.total})…`
        : phase;

  return (
    <div className="space-y-6">
      <div className="rounded-lg border bg-accent/50 p-4 text-sm">
        <p className="font-medium">How it works</p>
        <p className="mt-1 text-muted-foreground">
          Upload 4-12 varied selfies (different angles/backgrounds, no sunglasses). We
          fine-tune an AI model on your face, then generate 8 professional headshots.
          Training takes ~15-20 minutes; keep this tab open or come back later.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label>Headshot style</Label>
          <Select value={style} onValueChange={setStyle}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STYLES.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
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
            toast.warning(`Only ${files.length} photos selected — at least 4 needed`);
          }
        }}
        label="Upload 4-12 selfies"
        hint="Different angles & backgrounds work best. 100 credits per job (8 headshots)."
      />

      <Button onClick={start} disabled={busy || images.length < 4} className="w-full">
        {busy ? (
          <>
            <LoaderCircle className="animate-spin" /> Starting…
          </>
        ) : (
          "Generate headshots (100 credits)"
        )}
      </Button>

      {phase && phase !== "succeeded" && phase !== "failed" && (
        <div className="space-y-2 rounded-xl border p-4">
          <p className="flex items-center gap-2 text-sm font-medium">
            <LoaderCircle className="size-4 animate-spin text-primary" />
            {statusLabel}
          </p>
          <Progress value={(progress.generated / progress.total) * 100} />
          <p className="text-xs text-muted-foreground">Job id: {jobId}</p>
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
