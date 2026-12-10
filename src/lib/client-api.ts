"use client";

import { toast } from "sonner";
import { translate } from "./i18n/config";
import { dictEn } from "./i18n/en";
import { dictZh } from "./i18n/zh";
import { localizedHref } from "./i18n/routing";

/** Follow the actual rendered page, including a direct /zh visit. */
function clientLocale(): "en" | "zh" {
  if (typeof document === "undefined") return "en";
  return document.documentElement.lang.startsWith("zh") ? "zh" : "en";
}

/** Translator for non-component modules (toasts in API helpers). */
function ct(path: string, vars?: Record<string, string | number>): string {
  const dict = clientLocale() === "zh" ? dictZh : dictEn;
  return translate(dict as Record<string, unknown>, path, vars);
}

export class ClientApiError extends Error {
  constructor(
    message: string,
    public code?: string,
    public status?: number,
  ) {
    super(message);
  }
}

/**
 * Message for a failed call: the API's own when it sent one. A proxy error
 * page, gateway timeout or 502 has no JSON body, so those fall back instead
 * of surfacing a bare status code (or a network page) to the user.
 */
export async function apiErrorMessage(res: Response, fallback: string): Promise<string> {
  const data: { error?: unknown; code?: unknown } | null = await res.json().catch(() => null);
  const verificationMessages: Record<string, string> = {
    EMAIL_NOT_CONFIGURED: "auth.emailNotConfigured",
    EMAIL_DELIVERY_FAILED: "auth.emailFailed",
    VERIFICATION_INVALID: "auth.invalidVerification",
    VERIFICATION_RATE_LIMIT: "auth.verificationRateLimit",
  };
  if (typeof data?.code === "string" && verificationMessages[data.code]) return ct(verificationMessages[data.code]);
  if (data && typeof data.error === "string" && data.error) return data.error;
  return res.status >= 500 ? ct("toasts.serverError") : fallback;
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
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    const message = ct("toasts.networkError");
    toast.error(message);
    throw new ClientApiError(message);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const code = data?.code;
    const message =
      data?.error ?? (res.status >= 500 ? ct("toasts.serverError") : `Request failed (${res.status})`);
    if (code === "INSUFFICIENT_CREDITS") {
      toast.error(ct("toasts.notEnoughCredits"), {
        description: ct("toasts.notEnoughCreditsDesc", { message }),
        action: {
          label: ct("toasts.buyCreditsAction"),
          // A full document load is intended here: there is no router in a
          // toast action, and it must also clear state from any page.
          onClick: () => (window.location.href = localizedHref("/pricing", clientLocale())),
        },
      });
    } else if (res.status === 401) {
      toast.error(ct("toasts.pleaseLogIn"));
      // Session gone: reload the whole document rather than patch client state.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
    } else {
      toast.error(message);
    }
    throw new ClientApiError(message, code, res.status);
  }
  if (data?.mock && !url.endsWith("/remove-bg")) {
    toast.warning(ct("toasts.demoResult"));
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
  if (!res.ok) {
    throw new ClientApiError(await apiErrorMessage(res, ct("toasts.networkError")), undefined, res.status);
  }
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(blob);
  });
}
