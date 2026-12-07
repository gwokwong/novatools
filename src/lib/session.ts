import { SignJWT, jwtVerify } from "jose";

/**
 * Edge-safe session token helpers (jose only, no node builtins beyond
 * Web Crypto) so both middleware and route handlers can use them.
 */

export const SESSION_COOKIE = "nova_session";
export const SESSION_DAYS = 30;

export interface SessionPayload {
  userId: string;
  email: string;
}

function secretKey(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET ?? "dev-only-secret-change-me-in-production";
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(payload: SessionPayload) {
  return new SignJWT({ email: payload.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secretKey());
}

export async function verifySessionToken(
  token: string,
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (!payload.sub) return null;
    return {
      userId: payload.sub,
      email: (payload.email as string) ?? "",
    };
  } catch {
    return null;
  }
}
