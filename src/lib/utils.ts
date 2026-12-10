import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Stands in for window.location so the check also works during server rendering.
const SAME_ORIGIN = "http://same-origin.invalid";

/**
 * Restricts a user-supplied return path (`?next=`) to this origin. It has to
 * be parsed the way the browser will: "//host", "/\host" and embedded tabs
 * all turn a value that starts with "/" into a navigation to another site.
 */
export function safeNextPath(
  value: string | null | undefined,
  fallback = "/dashboard",
): string {
  if (!value || !value.startsWith("/")) return fallback;
  try {
    const url = new URL(value, SAME_ORIGIN);
    if (url.origin !== SAME_ORIGIN) return fallback;
    const path = url.pathname + url.search + url.hash;
    return decodeURIComponent(url.pathname).startsWith("//") ? fallback : path;
  } catch {
    return fallback;
  }
}

/**
 * Timestamp for `Date`. Go writes RFC 3339 with up to nanosecond precision
 * ("…T10:00:00.123456789Z"), which Safari's parser rejects; browsers agree
 * on at most three fractional digits.
 */
export function parseServerDate(value: string): number {
  return Date.parse(
    value.replace(/\.\d+(?=Z|[+-]\d\d:?\d\d$)/, (fraction) => fraction.slice(0, 4)),
  );
}

const CJK_RE = /[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g;

/**
 * Word count for billing: CJK characters count as one word each; everything
 * else is split on whitespace.
 */
export function countWords(text: string): number {
  const cjkCount = (text.match(CJK_RE) ?? []).length;
  const rest = text.replace(CJK_RE, " ").trim();
  const latinWords = rest ? rest.split(/\s+/).filter(Boolean).length : 0;
  return cjkCount + latinWords;
}

/**
 * Chargeable units for word-based tools: rounded up to the nearest 1000 words,
 * minimum 1.
 */
export function chargeableUnits(text: string, unitsPerCharge = 1): number {
  const words = countWords(text);
  if (words === 0) return 0;
  return Math.max(1, Math.ceil(words / 1000)) * unitsPerCharge;
}
