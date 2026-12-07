import { getSession } from "@/lib/auth";
import { getBalance } from "@/lib/credits";
import { handleApi } from "@/lib/api";

export async function GET() {
  return handleApi(async () => {
    const session = await getSession();
    if (!session) return { user: null };
    return {
      user: {
        id: session.userId,
        email: session.email,
        credits: getBalance(session.userId),
      },
    };
  });
}
