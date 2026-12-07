import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

const PROTECTED_PAGES = ["/dashboard", "/billing"];
const PROTECTED_APIS = ["/api/tools", "/api/billing/checkout", "/api/credits", "/api/files"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isProtectedPage = PROTECTED_PAGES.some((p) => pathname.startsWith(p));
  const isProtectedApi = PROTECTED_APIS.some((p) => pathname.startsWith(p));
  if (!isProtectedPage && !isProtectedApi) return NextResponse.next();

  // The pack catalog on the checkout endpoint is public (pricing page).
  // Only the POST (buy) requires a session.
  if (pathname === "/api/billing/checkout" && req.method === "GET") {
    return NextResponse.next();
  }

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (!session) {
    if (isProtectedApi) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/billing/:path*",
    "/api/tools/:path*",
    "/api/billing/checkout",
    "/api/credits/:path*",
    "/api/files/:path*",
  ],
};
