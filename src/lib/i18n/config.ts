export const locales = ["en", "zh"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";
export const LOCALE_COOKIE = "nova-locale";

export type Dictionary = Record<string, unknown>;

/** Resolve a dot-path like "home.title1" in a dictionary (arrays/objects pass through). */
export function resolve(dict: Dictionary, path: string): unknown {
  let cur: unknown = dict;
  for (const part of path.split(".")) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

/** Translate a dot-path with {var} interpolation; falls back to the key. */
export function translate(
  dict: Dictionary,
  path: string,
  vars?: Record<string, string | number>,
): string {
  const value = resolve(dict, path);
  let text: string;
  if (typeof value === "string") text = value;
  else if (Array.isArray(value)) return path; // arrays are consumed directly
  else return path;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replaceAll(`{${k}}`, String(v));
    }
  }
  return text;
}
