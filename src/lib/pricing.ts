import type { ToolKey } from "./site";
import { chargeableUnits } from "./utils";

/** Free credits granted on signup so users can try every tool. */
export const SIGNUP_BONUS_CREDITS = 15;

export interface CreditPack {
  id: string;
  name: string;
  credits: number;
  priceUsd: number;
  perks: string[];
  featured?: boolean;
  productIdEnv: string;
}

export const CREDIT_PACKS: CreditPack[] = [
  {
    id: "starter",
    name: "Starter",
    credits: 100,
    priceUsd: 5.9,
    perks: ["100 credits", "Never expires", "All 8 tools"],
    productIdEnv: "CREEM_PRODUCT_STARTER",
  },
  {
    id: "pro",
    name: "Pro",
    credits: 400,
    priceUsd: 14.9,
    perks: ["400 credits", "Never expires", "Priority queue for headshots"],
    featured: true,
    productIdEnv: "CREEM_PRODUCT_PRO",
  },
  {
    id: "business",
    name: "Business",
    credits: 1500,
    priceUsd: 39,
    perks: ["1,500 credits", "Never expires", "Best value per credit"],
    productIdEnv: "CREEM_PRODUCT_BUSINESS",
  },
];

export function getPack(packId: string): CreditPack | undefined {
  return CREDIT_PACKS.find((p) => p.id === packId);
}

export function packProductId(pack: CreditPack): string | undefined {
  return process.env[pack.productIdEnv];
}

/**
 * Credit cost per tool call. Word-based tools are billed per 1,000 words
 * (rounded up). Headshot is a flat pack price. Compliance "fix" is charged
 * separately from "analyze" so users only pay for what they use.
 */
export const TOOL_COSTS: Record<ToolKey, number> = {
  "remove-bg": 1, // per image
  compliance: 1, // per analysis; auto-fix costs 1 more
  headshot: 100, // per job (8 headshots)
  detect: 1, // per 1000 words
  humanize: 2, // per 1000 words
  copy: 1, // per generation (5 variants per platform)
  resume: 10, // per optimization
  policy: 5, // per document set (privacy + terms)
};

export const COMPLIANCE_FIX_COST = 1;

/** Compute credit cost for a tool call. */
export function toolCost(
  tool: ToolKey,
  input?: { words?: string; images?: number },
): number {
  const base = TOOL_COSTS[tool];
  switch (tool) {
    case "remove-bg":
      return base * Math.max(1, input?.images ?? 1);
    case "detect":
      return chargeableUnits(input?.words ?? "", 1);
    case "humanize":
      return chargeableUnits(input?.words ?? "", 2);
    default:
      return base;
  }
}
