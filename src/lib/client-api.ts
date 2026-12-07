"use client";

import { toast } from "sonner";

export class ClientApiError extends Error {
  constructor(
    message: string,
    public code?: string,
    public status?: number,
  ) {
    super(message);
  }
}

/** GET JSON and return parsed body, turning errors into ClientApiError. */
export async function apiGet<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ClientApiError(
      data?.error ?? `Request failed (${res.status})`,
      data?.code,
      res.status,
    );
  }
  return data as T;
}

/** POST JSON and return parsed body, turning errors into ClientApiError. */
export async function apiPost<T>(
  url: string,
  body: unknown,
  method: "POST" | "PUT" = "POST",
): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const code = data?.code;
    const message = data?.error ?? `Request failed (${res.status})`;
    if (code === "INSUFFICIENT_CREDITS") {
      toast.error("Not enough credits", {
        description: `${message} — top up on the pricing page.`,
        action: {
          label: "Buy credits",
          onClick: () => (window.location.href = "/pricing"),
        },
      });
    } else if (res.status === 401) {
      toast.error("Please log in first");
      window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
    } else {
      toast.error(message);
    }
    throw new ClientApiError(message, code, res.status);
  }
  return data as T;
}

/** Strip the data: prefix from a data URL to get raw base64. */
export function dataUrlToBase64(dataUrl: string): string {
  const idx = dataUrl.indexOf(",");
  return idx === -1 ? dataUrl : dataUrl.slice(idx + 1);
}

export function mimeTypeFromDataUrl(dataUrl: string): string {
  const match = dataUrl.match(/^data:([^;,]+)/);
  return match?.[1] ?? "image/png";
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  a.click();
}

export function downloadText(content: string, filename: string, mime = "text/plain") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Read file contents into a data URL for previews / downloads. */
export async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export async function fetchAsDataUrl(url: string): Promise<string> {
  const res = await fetch(url);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(blob);
  });
}
