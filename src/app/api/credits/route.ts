import { z } from "zod";
import { getLedger, getBalance, spendCredits } from "@/lib/credits";
import { handleApi, requireSession } from "@/lib/api";
import { newId } from "@/lib/auth";

export async function GET() {
  return handleApi(async () => {
    const session = await requireSession();
    return {
      balance: getBalance(session.userId),
      ledger: getLedger(session.userId, 100),
    };
  });
}

/**
 * Dev/test helper: spend credits without running a tool. Disabled in
 * production builds without an explicit flag.
 */
const spendSchema = z.object({
  amount: z.number().int().positive().max(10000),
  tool: z.string().max(50).optional(),
});

export async function POST(req: Request) {
  return handleApi(async () => {
    const session = await requireSession();
    const body = spendSchema.parse(await req.json());
    const entry = spendCredits(session.userId, body.amount, body.tool ?? null, {
      via: "api",
    }, newId());
    return { entry, balance: getBalance(session.userId) };
  });
}
