import type { ToolKey } from "@/lib/site";
import { resolve } from "./config";
import { getDictionary, getLocale } from "./server";

export interface ToolPageContent {
  name: string;
  intro: string;
  cost: string;
  how: string[];
  faqs: { q: string; a: string }[];
}

/** Localized tool page content for metadata + ToolPageShell. */
export async function getToolPageContent(key: ToolKey): Promise<ToolPageContent> {
  const locale = await getLocale();
  const dict = getDictionary(locale) as Record<string, unknown>;
  const tool = (resolve(dict, `tools.${key}`) ?? {}) as Record<string, unknown>;
  const how = tool.how;
  const faqs = tool.faqs;
  return {
    name: typeof tool.name === "string" ? tool.name : key,
    intro: typeof tool.intro === "string" ? tool.intro : "",
    cost: typeof tool.cost === "string" ? tool.cost : "",
    how: Array.isArray(how) ? (how as string[]) : [],
    faqs: Array.isArray(faqs) ? (faqs as { q: string; a: string }[]) : [],
  };
}
