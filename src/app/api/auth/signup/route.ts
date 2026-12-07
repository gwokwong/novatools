import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { getBalance, grantCredits } from "@/lib/credits";
import { ApiError, checkRateLimit, handleApi } from "@/lib/api";
import { hashPassword, newId, setSessionCookie } from "@/lib/auth";
import { SIGNUP_BONUS_CREDITS } from "@/lib/pricing";

const signupSchema = z.object({
  email: z.string().email().max(200),
  password: z.string().min(8).max(100),
});

export async function POST(req: Request) {
  return handleApi(async () => {
    checkRateLimit(req, "signup", 10, 60 * 60 * 1000);
    const body = signupSchema.parse(await req.json());
    const email = body.email.toLowerCase().trim();

    const existing = db.select().from(users).where(eq(users.email, email)).get();
    if (existing) {
      throw new ApiError(409, "An account with this email already exists");
    }

    const id = newId();
    const passwordHash = await hashPassword(body.password);
    db.insert(users).values({ id, email, passwordHash, creditBalance: 0 }).run();

    // one-time signup bonus, idempotent per user
    grantCredits(id, SIGNUP_BONUS_CREDITS, "signup_bonus", `signup:${id}`);

    await setSessionCookie({ userId: id, email });
    return { user: { id, email, credits: getBalance(id) } };
  });
}
