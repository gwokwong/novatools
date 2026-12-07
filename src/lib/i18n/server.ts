import { cookies, headers } from "next/headers";
import {
  defaultLocale,
  LOCALE_COOKIE,
  translate,
  type Dictionary,
  type Locale,
} from "./config";
import { dictEn } from "./en";
import { dictZh } from "./zh";

const dictionaries: Record<Locale, Dictionary> = { en: dictEn, zh: dictZh };

/**
 * Locale for the current request: cookie first, then Accept-Language,
 * then the default (en).
 */
export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  const saved = store.get(LOCALE_COOKIE)?.value;
  if (saved === "en" || saved === "zh") return saved;
  const h = await headers();
  const accept = (h.get("accept-language") ?? "").toLowerCase().trim();
  if (accept.startsWith("zh")) return "zh";
  return defaultLocale;
}

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

/** Server-side translator bound to a locale. */
export function translator(locale: Locale) {
  const dict = dictionaries[locale];
  return (path: string, vars?: Record<string, string | number>) =>
    translate(dict, path, vars);
}

export type Translator = ReturnType<typeof translator>;
