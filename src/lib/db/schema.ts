import { sql } from "drizzle-orm";
import {
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const users = sqliteTable(
  "users",
  {
    id: text("id").primaryKey(), // uuid
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    creditBalance: integer("credit_balance").notNull().default(0),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`),
  },
  (t) => [uniqueIndex("users_email_unique").on(t.email)],
);

/**
 * Append-only credit ledger. `creditBalance` on users is a cache; the ledger is
 * the source of truth for audits and idempotency.
 */
export const creditLedger = sqliteTable(
  "credit_ledger",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    delta: integer("delta").notNull(), // positive = grant, negative = spend
    balanceAfter: integer("balance_after").notNull(),
    reason: text("reason").notNull(), // signup_bonus | purchase | tool_usage | refund | refund_revoke
    refKey: text("ref_key"), // idempotency key (creem event id, job id, ...)
    tool: text("tool"),
    meta: text("meta"), // JSON string
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`),
  },
  (t) => [
    index("credit_ledger_user_idx").on(t.userId, t.createdAt),
    // Guarantees idempotent grants/spends for a given (reason, refKey).
    uniqueIndex("credit_ledger_idem_idx").on(t.reason, t.refKey),
  ],
);

/**
 * Long-running AI jobs (headshot LoRA training + inference). Status is polled
 * from the provider; result files land in local storage.
 */
export const generationJobs = sqliteTable(
  "generation_jobs",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    tool: text("tool").notNull(), // e.g. "headshot"
    status: text("status").notNull(), // queued | training | generating | succeeded | failed
    providerJobId: text("provider_job_id"),
    params: text("params"), // JSON string
    resultFiles: text("result_files"), // JSON array of storage paths
    error: text("error"),
    creditsCharged: integer("credits_charged").notNull().default(0),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`),
  },
  (t) => [index("generation_jobs_user_idx").on(t.userId, t.createdAt)],
);

/** Uploaded & generated files kept on local disk, addressed by id. */
export const files = sqliteTable(
  "files",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    storagePath: text("storage_path").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    purpose: text("purpose").notNull(), // upload | result | headshot_input | ...
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`),
  },
  (t) => [index("files_user_idx").on(t.userId)],
);

/** Processed webhook event ids for cross-instance idempotency. */
export const webhookEvents = sqliteTable("webhook_events", {
  id: text("id").primaryKey(), // creem event id
  eventType: text("event_type").notNull(),
  payload: text("payload").notNull(),
  processedAt: text("processed_at")
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`),
});

export type User = typeof users.$inferSelect;
export type LedgerEntry = typeof creditLedger.$inferSelect;
export type GenerationJob = typeof generationJobs.$inferSelect;
export type FileRecord = typeof files.$inferSelect;
