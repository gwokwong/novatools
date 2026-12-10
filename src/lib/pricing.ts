import type { ToolKey } from "./site";

/** Free credits granted once after signup email verification. */
export const SIGNUP_BONUS_CREDITS = 15;

/** Keep in step with the pack catalog in server/internal/api/billing.go. */
export interface CreditPack {
  id: string;
  name: string;
  credits: number;
  priceUsd: number;
  perks: string[];
  featured?: boolean;
}

export const CREDIT_PACKS: CreditPack[] = [
  {
    id: "starter",
    name: "Starter",
    credits: 100,
    priceUsd: 5.9,
    perks: ["100 credits", "Never expires", "All 8 tools"],
  },
  {
    id: "pro",
    name: "Pro",
    credits: 400,
    priceUsd: 14.9,
    perks: ["400 credits", "Never expires", "All 8 tools"],
    featured: true,
  },
  {
    id: "business",
    name: "Business",
    credits: 1500,
    priceUsd: 39,
    perks: ["1,500 credits", "Never expires", "Best value per credit"],
  },
];

export function getPack(packId: string): CreditPack | undefined {
  return CREDIT_PACKS.find((p) => p.id === packId);
}

/** Pack prices always show cents: "$5.90" and "$39.00", never "$5.9". */
export function formatUsd(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

/**
 * Credit cost per tool call, as shown on the pricing table and tool cards.
 * Word-based tools are billed per 1,000 words (rounded up). Headshot is a
 * flat pack price. Compliance "fix" is charged separately from "analyze".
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
