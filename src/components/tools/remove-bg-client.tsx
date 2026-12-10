"use client";

import { useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { UploadZone, type UploadedImage } from "@/components/shared/upload-zone";
import { useI18n } from "@/lib/i18n/provider";
import {
  apiPost,
  dataUrlToBase64,
  downloadDataUrl,
  fetchAsDataUrl,
  mimeTypeFromDataUrl,
} from "@/lib/client-api";

interface RemoveBgResponse {
  imageUrl: string;
  creditsSpent: number;
  balance: number;
  mock: boolean;
}

export function RemoveBgClient() {
  const { t } = useI18n();
  const [image, setImage] = useState<UploadedImage | null>(null);
  const [result, setResult] = useState<RemoveBgResponse | null>(null);
  const [resultDataUrl, setResultDataUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);

  async function handleFiles(files: UploadedImage[]) {
    setImage(files[0] ?? null);
    setResult(null);
    setResultDataUrl(null);
  }

  async function run() {
    if (!image) return;
    setBusy(true);
    setResult(null);
    setResultDataUrl(null);
    try {
      const data = await apiPost<RemoveBgResponse>("/api/tools/remove-bg", {
        imageBase64: dataUrlToBase64(image.base64),
        mimeType: mimeTypeFromDataUrl(image.base64),
      });
      setResult(data);
      if (data.mock) {
        toast.warning(t("tools.remove-bg.client.mockWarn"));
      }
      toast.success(
        t("tools.remove-bg.client.doneToast", {
          cost: data.creditsSpent,
          balance: data.balance,
        }),
      );
    } catch {
      // toast already shown by apiPost
    } finally {
      setBusy(false);
    }
  }

  async function download() {
    if (!result) return;
    setDownloading(true);
    try {
      const dataUrl = resultDataUrl ?? await fetchAsDataUrl(result.imageUrl);
      setResultDataUrl(dataUrl);
      downloadDataUrl(dataUrl, "no-background.png");
    } catch {
      toast.error(t("toasts.networkError"));
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <UploadZone
          disabled={busy || downloading}
          onFiles={handleFiles}
          label={t("tools.remove-bg.client.uploadLabel")}
          hint={t("tools.remove-bg.client.uploadHint")}
        />
        <Button className="mt-4 w-full" onClick={run} disabled={!image || busy || downloading}>
          {busy ? (
            <>
              <LoaderCircle className="animate-spin" /> {t("tools.remove-bg.client.running")}
            </>
          ) : (
            t("tools.remove-bg.client.button")
          )}
        </Button>
      </div>
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed p-4">
        {result && image ? (
          <>
            <div className="flex w-full gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.previewUrl}
                alt="original"
                className="max-h-64 w-1/2 rounded-lg border object-contain"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resultDataUrl ?? result.imageUrl}
                alt="result"
                className="max-h-64 w-1/2 rounded-lg border bg-[repeating-conic-gradient(#3f3f46_0%_25%,#18181b_0%_50%)] bg-[length:16px_16px] object-contain"
              />
            </div>
            <div className="mt-4 flex items-center gap-2">
              {result.mock && <Badge variant="warning">mock</Badge>}
              <Button
                variant="outline"
                size="sm"
                disabled={downloading}
                onClick={() => void download()}
              >
                <Download className="size-4" /> {t("tools.remove-bg.client.downloadPng")}
              </Button>
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            {t("tools.remove-bg.client.placeholder")}
          </p>
        )}
      </div>
    </div>
  );
}
