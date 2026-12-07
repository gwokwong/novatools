import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { getBalance } from "@/lib/credits";
import { ApiError, checkRateLimit, handleApi } from "@/lib/api";
import { setSessionCookie, verifyPassword } from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().email().max(200),
  password: z.string().max(100),
});

export async function POST(req: Request) {
  return handleApi(async () => {
    checkRateLimit(req, "login", 20, 15 * 60 * 1000);
    const body = loginSchema.parse(await req.json());
    const email = body.email.toLowerCase().trim();

    const user = db.select().from(users).where(eq(users.email, email)).get();
    if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
      throw new ApiError(401, "Invalid email or password");
    }
    await setSessionCookie({ userId: user.id, email: user.email });
    return {
      user: { id: user.id, email: user.email, credits: getBalance(user.id) },
    };
  });
}
