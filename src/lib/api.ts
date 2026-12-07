import { NextResponse } from "next/server";
import { getSession } from "./auth";
import { clientIp, rateLimit } from "./rate-limit";
import { InsufficientCreditsError } from "./credits";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Require an authenticated session inside a route handler. */
export async function requireSession() {
  const session = await getSession();
  if (!session) throw new ApiError(401, "Authentication required");
  return session;
}

/** Basic per-IP rate limit for sensitive endpoints. */
export function checkRateLimit(
  req: Request,
  bucket: string,
  limit: number,
  windowMs: number,
) {
  const { ok, retryAfterSec } = rateLimit(`${bucket}:${clientIp(req)}`, limit, windowMs);
  if (!ok) {
    throw new ApiError(429, `Too many requests, retry in ${retryAfterSec}s`);
  }
}

/** Wrap a route handler with uniform error handling. */
export function handleApi<T>(fn: () => Promise<T>): Promise<Response> {
  return fn()
    .then((data) => {
      // Handlers may return a raw Response (binary files, custom headers).
      if (data instanceof Response) return data;
      return NextResponse.json(data ?? { ok: true });
    })
    .catch((err) => {
      if (err instanceof InsufficientCreditsError) {
        return NextResponse.json(
          {
            error: "Not enough credits",
            code: "INSUFFICIENT_CREDITS",
            required: err.required,
            available: err.available,
          },
          { status: 402 },
        );
      }
      if (err instanceof ApiError) {
        return NextResponse.json(
          { error: err.message, code: err.code },
          { status: err.status },
        );
      }
      console.error("[api]", err);
      const message =
        err instanceof Error ? err.message : "Internal server error";
      return NextResponse.json({ error: message }, { status: 500 });
    });
}
