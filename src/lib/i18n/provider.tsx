"use client";

import { createContext, useContext, type ReactNode } from "react";
import { resolve, translate, type Locale } from "./config";
import { dictEn } from "./en";
import { dictZh } from "./zh";

const dictionaries = { en: dictEn, zh: dictZh } as const;

interface I18nContextValue {
  locale: Locale;
  t: (path: string, vars?: Record<string, string | number>) => string;
  /** Get the raw value at a path (arrays, nested objects). */
  raw: (path: string) => unknown;
  dict: (typeof dictionaries)[Locale];
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  const dict = dictionaries[locale];
  const value: I18nContextValue = {
    locale,
    dict,
    t: (path, vars) => translate(dict, path, vars),
    raw: (path) => resolve(dict, path),
  };
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
