import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "./db";
import { creditLedger, users } from "./db/schema";
import { newId } from "./auth";

export type LedgerReason =
  | "signup_bonus"
  | "purchase"
  | "tool_usage"
  | "refund"
  | "revoke";

export class InsufficientCreditsError extends Error {
  constructor(
    public required: number,
    public available: number,
  ) {
    super(`Insufficient credits: need ${required}, have ${available}`);
    this.name = "InsufficientCreditsError";
  }
}

export interface LedgerEntryView {
  id: string;
  delta: number;
  balanceAfter: number;
  reason: LedgerReason;
  tool: string | null;
  meta: Record<string, unknown> | null;
  createdAt: string;
}

function parseMeta(raw: string | null): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function toView(row: typeof creditLedger.$inferSelect): LedgerEntryView {
  return {
    id: row.id,
    delta: row.delta,
    balanceAfter: row.balanceAfter,
    reason: row.reason as LedgerReason,
    tool: row.tool,
    meta: parseMeta(row.meta),
    createdAt: row.createdAt,
  };
}

export function getBalance(userId: string): number {
  const row = db
    .select({ balance: users.creditBalance })
    .from(users)
    .where(eq(users.id, userId))
    .get();
  return row?.balance ?? 0;
}

/**
 * Spend credits atomically. Throws InsufficientCreditsError when the balance
 * is too low. `refKey` should be a unique id per spend (defaults to a new uuid).
 */
export function spendCredits(
  userId: string,
  amount: number,
  tool: string | null,
  meta?: Record<string, unknown>,
  refKey?: string,
): LedgerEntryView {
  if (amount <= 0) throw new Error("Spend amount must be positive");
  return db.transaction((tx) => {
    const user = tx.select().from(users).where(eq(users.id, userId)).get();
    if (!user) throw new Error("User not found");
    if (user.creditBalance < amount) {
      throw new InsufficientCreditsError(amount, user.creditBalance);
    }
    const balanceAfter = user.creditBalance - amount;
    tx.update(users)
      .set({ creditBalance: balanceAfter })
      .where(eq(users.id, userId))
      .run();
    const entry = tx
      .insert(creditLedger)
      .values({
        id: newId(),
        userId,
        delta: -amount,
        balanceAfter,
        reason: "tool_usage",
        refKey: refKey ?? newId(),
        tool,
        meta: meta ? JSON.stringify(meta) : null,
      })
      .returning()
      .get();
    return toView(entry);
  });
}

/**
 * Grant credits idempotently. If (reason, refKey) was already recorded, the
 * existing entry is returned and nothing changes — safe for webhook retries.
 */
export function grantCredits(
  userId: string,
  amount: number,
  reason: LedgerReason,
  refKey: string,
  meta?: Record<string, unknown>,
): { entry: LedgerEntryView; alreadyProcessed: boolean } {
  if (amount <= 0) throw new Error("Grant amount must be positive");
  return db.transaction((tx) => {
    const existing = tx
      .select()
      .from(creditLedger)
      .where(and(eq(creditLedger.reason, reason), eq(creditLedger.refKey, refKey)))
      .get();
    if (existing) {
      return { entry: toView(existing), alreadyProcessed: true };
    }
    const user = tx.select().from(users).where(eq(users.id, userId)).get();
    if (!user) throw new Error("User not found");
    const balanceAfter = user.creditBalance + amount;
    tx.update(users)
      .set({ creditBalance: balanceAfter })
      .where(eq(users.id, userId))
      .run();
    const entry = tx
      .insert(creditLedger)
      .values({
        id: newId(),
        userId,
        delta: amount,
        balanceAfter,
        reason,
        refKey,
        meta: meta ? JSON.stringify(meta) : null,
      })
      .returning()
      .get();
    return { entry: toView(entry), alreadyProcessed: false };
  });
}

/** Refund a previous spend (auto-refund when a tool run fails). */
export function refundCredits(
  userId: string,
  spendEntry: LedgerEntryView,
  note?: string,
): LedgerEntryView {
  const { entry } = grantCredits(
    userId,
    Math.abs(spendEntry.delta),
    "refund",
    `refund:${spendEntry.id}`,
    note ? { note } : undefined,
  );
  return entry;
}

/**
 * Remove previously granted credits (e.g. a purchase was refunded). The
 * balance may go negative — flagged accounts can be handled manually.
 * Idempotent via (reason='revoke', refKey).
 */
export function revokeCredits(
  userId: string,
  amount: number,
  refKey: string,
  meta?: Record<string, unknown>,
): { entry: LedgerEntryView; alreadyProcessed: boolean } {
  if (amount <= 0) throw new Error("Revoke amount must be positive");
  return db.transaction((tx) => {
    const existing = tx
      .select()
      .from(creditLedger)
      .where(and(eq(creditLedger.reason, "revoke"), eq(creditLedger.refKey, refKey)))
      .get();
    if (existing) {
      return { entry: toView(existing), alreadyProcessed: true };
    }
    const user = tx.select().from(users).where(eq(users.id, userId)).get();
    if (!user) throw new Error("User not found");
    const balanceAfter = user.creditBalance - amount;
    tx.update(users)
      .set({ creditBalance: balanceAfter })
      .where(eq(users.id, userId))
      .run();
    const entry = tx
      .insert(creditLedger)
      .values({
        id: newId(),
        userId,
        delta: -amount,
        balanceAfter,
        reason: "revoke",
        refKey,
        meta: meta ? JSON.stringify(meta) : null,
      })
      .returning()
      .get();
    return { entry: toView(entry), alreadyProcessed: false };
  });
}

/** Find purchase ledger entries whose meta matches a Creem order/checkout id. */
export function findPurchaseByCreemRef(
  userId: string,
  refs: { orderId?: string; checkoutId?: string },
): LedgerEntryView | undefined {
  const rows = db
    .select()
    .from(creditLedger)
    .where(and(eq(creditLedger.userId, userId), eq(creditLedger.reason, "purchase")))
    .orderBy(desc(creditLedger.createdAt))
    .limit(200)
    .all();
  return rows
    .map(toView)
    .find((entry) => {
      const meta = entry.meta as
        | { orderId?: string; checkoutId?: string }
        | null;
      if (!meta) return false;
      if (refs.orderId && meta.orderId === refs.orderId) return true;
      if (refs.checkoutId && meta.checkoutId === refs.checkoutId) return true;
      return false;
    });
}

export function getLedger(
  userId: string,
  limit = 50,
): LedgerEntryView[] {
  return db
    .select()
    .from(creditLedger)
    .where(eq(creditLedger.userId, userId))
    .orderBy(desc(creditLedger.createdAt))
    .limit(limit)
    .all()
    .map(toView);
}

/** Aggregated spend per tool, for dashboard stats. */
export function getUsageByTool(userId: string) {
  return db
    .select({
      tool: creditLedger.tool,
      spent: sql<number>`sum(-${creditLedger.delta})`,
      calls: sql<number>`count(*)`,
    })
    .from(creditLedger)
    .where(
      and(eq(creditLedger.userId, userId), eq(creditLedger.reason, "tool_usage")),
    )
    .groupBy(creditLedger.tool)
    .all();
}
