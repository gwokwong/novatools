import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";
import { PUBLIC_PATHS, unlocalizedPath } from "@/lib/i18n/routing";

const PROTECTED_PAGES = ["/dashboard", "/billing"];
const PROTECTED_APIS = ["/api/tools", "/api/billing/checkout", "/api/credits", "/api/files"];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // Overwrite incoming locale headers; a visitor cannot select another
  // language for a canonical URL by forging a header or changing a cookie.
  const requestHeaders = new Headers(req.headers);
  requestHeaders.delete("x-nova-locale");
  const plain = unlocalizedPath(pathname);
  if (PUBLIC_PATHS.includes(plain)) {
    requestHeaders.set("x-nova-locale", pathname === plain ? "en" : "zh");
    return NextResponse.next({ request: { headers: requestHeaders } });
  }
  const isProtectedPage = PROTECTED_PAGES.some((p) => pathname.startsWith(p));
  const isProtectedApi = PROTECTED_APIS.some((p) => pathname.startsWith(p));
  if (!isProtectedPage && !isProtectedApi) return NextResponse.next({ request: { headers: requestHeaders } });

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
    // Keep the query, so a return to /billing/success?pack=pro still works.
    loginUrl.searchParams.set("next", pathname + req.nextUrl.search);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: [
    "/((?!api|_next|.*\\.).*)",
    "/dashboard/:path*",
    "/billing/:path*",
    "/api/tools/:path*",
    "/api/billing/checkout",
    "/api/credits/:path*",
    "/api/files/:path*",
  ],
};
