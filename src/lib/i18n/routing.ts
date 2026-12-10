import { tools } from "../site";
import type { Locale } from "./config";

export const PUBLIC_PATHS = ["/", "/pricing", ...tools.map((tool) => tool.href), "/privacy-policy", "/terms-of-service"];

export function unlocalizedPath(path: string): string {
  return path === "/zh" ? "/" : path.startsWith("/zh/") ? path.slice(3) : path;
}

export function localizedPath(path: string, locale: Locale): string {
  const plain = unlocalizedPath(path);
  return locale === "zh" ? `/zh${plain === "/" ? "" : plain}` : plain;
}

export function localizedHref(href: string, locale: Locale): string {
  const [path] = href.split(/[?#]/);
  const plain = unlocalizedPath(path);
  return PUBLIC_PATHS.includes(plain) ? localizedPath(plain, locale) + href.slice(path.length) : href;
}
