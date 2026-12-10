import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "./session";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number };

/**
 * Calls the Go API with the request's session cookie and reports the HTTP
 * status instead of throwing, so each caller decides how to degrade. Only an
 * unreachable API rejects.
 */
export async function serverApiResult<T>(path: string): Promise<ApiResult<T>> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const base = process.env.GO_API_URL ?? `http://127.0.0.1:${process.env.GO_PORT ?? "8080"}`;
  try {
    const response = await fetch(`${base}${path}`, {
      headers: token ? { Cookie: `${SESSION_COOKIE}=${token}` } : {},
      cache: "no-store",
    });
    if (!response.ok) return { ok: false, status: response.status };
    return { ok: true, data: (await response.json()) as T };
  } catch (error) {
    throw new Error(`Go API request failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/** Server components use the same Go API as the browser, with the session cookie. */
export async function serverApi<T>(path: string): Promise<T> {
  const result = await serverApiResult<T>(path);
  if (!result.ok) {
    if (result.status === 401) redirect("/login");
    throw new Error(`Go API request failed (${result.status})`);
  }
  return result.data;
}
