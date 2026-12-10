import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { serverApiResult } from "./server-api";

export interface LedgerEntryView {
  id: string;
  delta: number;
  balanceAfter: number;
  reason: string;
  tool: string | null;
  meta: { packId?: string; checkoutId?: string } | null;
  createdAt: string;
}
interface CreditAccount {
  balance: number;
  emailVerified: boolean;
  completedRunIds: string[];
  ledger: LedgerEntryView[];
  usage: { tool: string | null; spent: number; calls: number }[];
}
// One request per server render, shared by both readers below.
const fetchAccount = cache(() => serverApiResult<CreditAccount>("/api/credits"));

/** Strict read for the pages that are about the account itself. */
export const getCreditAccount = cache(async (): Promise<CreditAccount> => {
  const result = await fetchAccount();
  if (!result.ok) {
    if (result.status === 401) redirect("/login");
    throw new Error(`Could not load credits (${result.status})`);
  }
  return result.data;
});

/**
 * Balance for the navigation shell. Returns null when it cannot be read, so
 * an API outage costs the balance display instead of every page.
 */
export const getCreditBalance = cache(async (): Promise<number | null> => {
  try {
    const result = await fetchAccount();
    return result.ok ? result.data.balance : null;
  } catch {
    return null;
  }
});
