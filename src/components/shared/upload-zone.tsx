"use client";

import { useCallback, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

/** English fallbacks used only when a caller does not pass localized text. */
const FALLBACK = {
  label: "Click or drag images here",
  hint: "PNG, JPG or WebP",
};

export interface UploadedImage {
  file: File;
  base64: string; // data URL
  previewUrl: string;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export function UploadZone({
  multiple = false,
  maxFiles = 1,
  maxFileSizeMb = 10,
  onFiles,
  className,
  label = FALLBACK.label,
  hint = FALLBACK.hint,
}: {
  multiple?: boolean;
  maxFiles?: number;
  maxFileSizeMb?: number;
  onFiles: (files: UploadedImage[]) => void;
  className?: string;
  label?: string;
  hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { t } = useI18n();
  const [dragOver, setDragOver] = useState(false);
  const [items, setItems] = useState<UploadedImage[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = useCallback(
    async (fileList: FileList | File[]) => {
      setError(null);
      const files = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
      if (files.length === 0) {
        setError(t("upload.selectImages"));
        return;
      }
      const limit = multiple ? maxFiles : 1;
      const selected = files.slice(0, limit);
      if (files.length > limit) {
        setError(t("upload.onlyFirst", { limit }));
      }
      const oversized = selected.find((f) => f.size > maxFileSizeMb * 1024 * 1024);
      if (oversized) {
        setError(t("upload.tooLarge", { name: oversized.name, mb: maxFileSizeMb }));
        return;
      }
      const uploaded: UploadedImage[] = [];
      for (const file of selected) {
        const base64 = await fileToDataUrl(file);
        uploaded.push({ file, base64, previewUrl: base64 });
      }
      setItems(uploaded);
      onFiles(uploaded);
    },
    [multiple, maxFiles, maxFileSizeMb, onFiles],
  );

  return (
    <div className={className}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          "flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition-colors",
          dragOver ? "border-primary bg-accent" : "border-border hover:border-primary/50",
        )}
      >
        <ImagePlus className="size-8 text-muted-foreground" />
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          multiple={multiple}
          className="hidden"
          onChange={(e) => {
            if (e.target.files) void handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
      {items.length > 0 && (
        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {t("upload.filesSelected", { count: items.length })}
            </p>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setItems([]);
                onFiles([]);
              }}
            >
              <X className="size-3.5" /> Clear
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {items.map((item, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={i}
                src={item.previewUrl}
                alt={item.file.name}
                className="size-16 rounded-md border object-cover"
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
