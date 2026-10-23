import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { CUSTOMER_AUTH_COOKIE, hasAdminCookie } from "@/lib/auth-cookie-names";
import { getSecurityHeaders } from "@/lib/security-headers";
import { supabaseAuthConfig } from "@/lib/supabase/env";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const adminRoute = pathname.startsWith("/b/admin") || pathname.startsWith("/api/admin");
  let response = NextResponse.next({ request: req });

  // Customer sessions use a separate Supabase cookie and never grant admin access.
  // Refresh SSR tokens before server components/actions read the session.
  const authConfig = !adminRoute ? supabaseAuthConfig() : null;
  if (authConfig) {
    const supabase = createServerClient(authConfig.url, authConfig.key, {
      cookieOptions: {
        name: CUSTOMER_AUTH_COOKIE,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
      },
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) req.cookies.set(name, value);
          response = NextResponse.next({ request: req });
          for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        },
      },
      auth: { flowType: "pkce", autoRefreshToken: false, detectSessionInUrl: false },
    });
    try {
      await supabase.auth.getClaims();
    } catch {
      // An Auth outage must not take the guest storefront offline. Account
      // routes still verify the user server-side before returning private data.
    }
  }

  if (!adminRoute) return response;
  if (pathname === "/b/admin/login" || hasAdminCookie(req.cookies)) return response;

  if (pathname.startsWith("/api/")) {
    const denied = NextResponse.json({ error: "Not signed in." }, { status: 401 });
    for (const cookie of response.cookies.getAll()) denied.cookies.set(cookie);
    return applySecurityHeaders(denied, true);
  }

  const url = req.nextUrl.clone();
  url.pathname = "/b/admin/login";
  url.search = "";
  const denied = NextResponse.redirect(url);
  for (const cookie of response.cookies.getAll()) denied.cookies.set(cookie);
  return applySecurityHeaders(denied, true);
}

function applySecurityHeaders(response: NextResponse, adminRoute: boolean) {
  for (const { key, value } of getSecurityHeaders()) response.headers.set(key, value);
  if (adminRoute) {
    response.headers.set("Cache-Control", "no-store, max-age=0");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
}

export const config = {
  matcher: ["/account/:path*", "/checkout", "/api/checkout", "/auth/callback", "/b/admin/:path*", "/api/admin/:path*"],
};
