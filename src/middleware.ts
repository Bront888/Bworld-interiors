import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE } from "@/lib/admin-cookie";

// First line of defence only: turns away requests that carry no admin session
// cookie at all. It cannot prove a cookie is valid (the edge runtime has no
// database), so every admin page, server action and API route ALSO verifies the
// session itself (see requireAdmin / guardAdminApi). Never rely on this alone.
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === "/b/admin/login") return NextResponse.next();
  if (req.cookies.has(ADMIN_COOKIE)) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const url = req.nextUrl.clone();
  url.pathname = "/b/admin/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/b/admin/:path*", "/api/admin/:path*"] };
