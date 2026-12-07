import { handleApi } from "@/lib/api";
import { clearSessionCookie } from "@/lib/auth";

export async function POST() {
  return handleApi(async () => {
    await clearSessionCookie();
    return { ok: true };
  });
}
