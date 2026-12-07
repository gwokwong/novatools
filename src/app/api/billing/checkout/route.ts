import { z } from "zod";
import { ApiError, checkRateLimit, handleApi, requireSession } from "@/lib/api";
import { createCheckoutSession, isCreemConfigured } from "@/lib/creem";
import { CREDIT_PACKS, getPack } from "@/lib/pricing";
import { site } from "@/lib/site";

const checkoutSchema = z.object({
  packId: z.string().min(1),
});

export async function POST(req: Request) {
  return handleApi(async () => {
    const session = await requireSession();
    checkRateLimit(req, "checkout", 10, 60 * 1000);

    const { packId } = checkoutSchema.parse(await req.json());
    const pack = getPack(packId);
    if (!pack) throw new ApiError(400, "Unknown credit pack");

    if (!isCreemConfigured()) {
      throw new ApiError(
        503,
        "Payments are not configured yet (missing CREEM_API_KEY). Contact support.",
        "PAYMENTS_NOT_CONFIGURED",
      );
    }

    const origin =
      process.env.NEXT_PUBLIC_SITE_URL ?? new URL(req.url).origin;
    const successUrl = `${origin}/billing/success?pack=${pack.id}`;

    const checkout = await createCheckoutSession({
      pack,
      userId: session.userId,
      userEmail: session.email,
      successUrl,
    });

    return { checkoutId: checkout.id, checkoutUrl: checkout.checkoutUrl };
  });
}

/** Pack catalog for the pricing page (no auth needed for GET). */
export async function GET() {
  return handleApi(async () => {
    return {
      packs: CREDIT_PACKS.map((p) => ({
        id: p.id,
        name: p.name,
        credits: p.credits,
        priceUsd: p.priceUsd,
        perks: p.perks,
        featured: p.featured ?? false,
      })),
      currency: "USD",
      site: site.name,
    };
  });
}
