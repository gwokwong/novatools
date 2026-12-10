"use client";

import NextLink from "next/link";
import type { ComponentProps } from "react";
import { useI18n } from "@/lib/i18n/provider";
import { localizedHref } from "@/lib/i18n/routing";

/** Keep public navigation within the reader's language version. */
export default function LocalizedLink(props: ComponentProps<typeof NextLink>) {
  const { locale } = useI18n();
  const href = typeof props.href === "string" ? localizedHref(props.href, locale) : props.href;
  return <NextLink {...props} href={href} />;
}
