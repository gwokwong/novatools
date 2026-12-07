import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCredits(n: number): string {
  return n.toLocaleString("en-US");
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
