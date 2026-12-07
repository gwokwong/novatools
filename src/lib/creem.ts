import { createHmac, timingSafeEqual } from "node:crypto";
import { CREDIT_PACKS, packProductId, type CreditPack } from "./pricing";

const PROD_API = "https://api.creem.io";
const TEST_API = "https://test-api.creem.io";

export function creemApiBase(): string {
  return process.env.CREEM_TEST_MODE === "true" ? TEST_API : PROD_API;
}

export function isCreemConfigured(): boolean {
  return Boolean(process.env.CREEM_API_KEY);
}

export interface CreateCheckoutParams {
  pack: CreditPack;
  userId: string;
  userEmail?: string;
  successUrl: string;
}

export interface CheckoutSession {
  id: string;
  checkoutUrl: string;
}

/** Create a Creem checkout session for a credit pack and return its URL. */
export async function createCheckoutSession(
  params: CreateCheckoutParams,
): Promise<CheckoutSession> {
  const apiKey = process.env.CREEM_API_KEY;
  if (!apiKey) throw new Error("CREEM_API_KEY is not configured");
  const productId = packProductId(params.pack);
  if (!productId) {
    throw new Error(
      `${params.pack.productIdEnv} is not configured for pack ${params.pack.id}`,
    );
  }

  const res = await fetch(`${creemApiBase()}/v1/checkouts`, {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      product_id: productId,
      request_id: `pack:${params.pack.id}:user:${params.userId}:${Date.now()}`,
      success_url: params.successUrl,
      customer: params.userEmail ? { email: params.userEmail } : undefined,
      metadata: {
        userId: params.userId,
        packId: params.pack.id,
        credits: params.pack.credits,
      },
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Creem checkout failed (${res.status}): ${text}`);
  }
  const data = (await res.json()) as { id: string; checkout_url: string };
  return { id: data.id, checkoutUrl: data.checkout_url };
}

/**
 * Verify the `creem-signature` header: HMAC-SHA256 hex digest of the raw body
 * keyed with the webhook secret. Constant-time comparison.
 */
export function verifyWebhookSignature(
  rawBody: string,
  signature: string | null,
): boolean {
  const secret = process.env.CREEM_WEBHOOK_SECRET;
  if (!secret) return false;
  if (!signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** Loose shape of the webhook events we care about. */
export interface CreemWebhookEvent {
  id: string;
  eventType: string;
  createdAt?: string;
  object?: {
    id?: string;
    metadata?: Record<string, unknown>;
    order?: { id?: string; amount?: number; currency?: string; refund_amount?: number };
    customer?: { id?: string; email?: string };
    subscription?: { id?: string };
  };
}

export function parsePackFromMetadata(
  metadata: Record<string, unknown> | undefined,
): CreditPack | undefined {
  const packId = metadata?.packId;
  if (typeof packId !== "string") return undefined;
  return CREDIT_PACKS.find((p) => p.id === packId);
}

export function parseUserIdFromMetadata(
  metadata: Record<string, unknown> | undefined,
): string | undefined {
  const userId = metadata?.userId;
  return typeof userId === "string" ? userId : undefined;
}
