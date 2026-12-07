/**
 * Simple in-memory sliding-window rate limiter. Fine for a single-instance
 * MVP; swap for Redis when running multiple instances.
 */
const buckets = new Map<string, number[]>();

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { ok: boolean; retryAfterSec: number } {
  const now = Date.now();
  const windowStart = now - windowMs;
  const hits = (buckets.get(key) ?? []).filter((t) => t > windowStart);
  if (hits.length >= limit) {
    const retryAfterMs = hits[0] + windowMs - now;
    return { ok: false, retryAfterSec: Math.ceil(retryAfterMs / 1000) };
  }
  hits.push(now);
  buckets.set(key, hits);
  // occasional cleanup to keep the map small
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) {
      if (v.every((t) => t <= windowStart)) buckets.delete(k);
    }
  }
  return { ok: true, retryAfterSec: 0 };
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}
