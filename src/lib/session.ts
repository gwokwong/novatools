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
  if (process.env.NODE_ENV === "production" &&
      (secret.length < 32 || secret === "dev-only-secret-change-me-in-production")) {
    throw new Error("Set AUTH_SECRET to a random secret of at least 32 characters");
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(payload: SessionPayload) {
  return new SignJWT({ email: payload.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setJti(crypto.randomUUID())
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secretKey());
}

export async function verifySessionToken(
  token: string,
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      algorithms: ["HS256"],
      requiredClaims: ["sub", "exp"],
    });
    if (!payload.sub) return null;
    return {
      userId: payload.sub,
      email: (payload.email as string) ?? "",
    };
  } catch {
    return null;
  }
}
