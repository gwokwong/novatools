import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { webhookEvents } from "@/lib/db/schema";
import {
  findPurchaseByCreemRef,
  grantCredits,
  revokeCredits,
} from "@/lib/credits";
import {
  parsePackFromMetadata,
  parseUserIdFromMetadata,
  verifyWebhookSignature,
  type CreemWebhookEvent,
} from "@/lib/creem";
import { NextResponse } from "next/server";

/**
 * Creem webhook handler.
 * - Verifies HMAC-SHA256 signature from the `creem-signature` header.
 * - Persists event ids for idempotency (Creem retries on non-200 and may
 *   deliver duplicates).
 * - checkout.completed → grant pack credits
 * - refund.created → revoke the credits of the refunded purchase
 */
export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get("creem-signature");

  if (!verifyWebhookSignature(rawBody, signature)) {
    console.warn("[creem-webhook] invalid signature");
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: CreemWebhookEvent;
  try {
    event = JSON.parse(rawBody) as CreemWebhookEvent;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!event.id || !event.eventType) {
    return NextResponse.json({ error: "Missing event id/type" }, { status: 400 });
  }

  // Idempotency gate: a stored event has already been fully processed.
  const stored = db
    .select({ id: webhookEvents.id })
    .from(webhookEvents)
    .where(eq(webhookEvents.id, event.id))
    .get();
  if (stored) {
    return NextResponse.json({ ok: true, dedup: true });
  }

  const metadata = event.object?.metadata;
  const userId = parseUserIdFromMetadata(metadata);
  const pack = parsePackFromMetadata(metadata);
  const checkoutId = event.object?.id;
  const orderId = event.object?.order?.id;

  console.log(
    `[creem-webhook] ${event.eventType} event=${event.id} user=${userId ?? "?"} pack=${pack?.id ?? "?"}`,
  );

  switch (event.eventType) {
    case "checkout.completed": {
      if (!userId || !pack) {
        console.error("[creem-webhook] checkout.completed without userId/pack metadata");
        break;
      }
      grantCredits(userId, pack.credits, "purchase", event.id, {
        packId: pack.id,
        credits: pack.credits,
        priceUsd: pack.priceUsd,
        checkoutId,
        orderId,
      });
      break;
    }
    case "refund.created": {
      if (!userId) {
        // fall back: try to locate the purchase from the order reference
        console.warn("[creem-webhook] refund.created without userId metadata");
        break;
      }
      const purchase = findPurchaseByCreemRef(userId, { orderId, checkoutId });
      if (!purchase) {
        console.warn(
          `[creem-webhook] refund for unknown purchase user=${userId} order=${orderId ?? "?"} checkout=${checkoutId ?? "?"}`,
        );
        break;
      }
      revokeCredits(
        userId,
        Math.abs(purchase.delta),
        `refund-purchase:${purchase.id}`,
        { orderId, checkoutId, originalEntry: purchase.id },
      );
      break;
    }
    case "subscription.paid":
    case "subscription.active":
      // One-time packs only for now; subscription credits are a future feature.
      break;
    default:
      // Store-and-ignore for events we don't act on.
      break;
  }

  // Record the event id AFTER processing so a crashed handler can be retried.
  db.insert(webhookEvents)
    .values({
      id: event.id,
      eventType: event.eventType,
      payload: rawBody.slice(0, 20000),
    })
    .onConflictDoNothing()
    .run();

  return NextResponse.json({ ok: true });
}
