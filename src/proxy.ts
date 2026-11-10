import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { CUSTOMER_AUTH_COOKIE, hasAdminCookie } from "@/lib/auth-cookie-names";
import { CUSTOMER_ACTIVITY_COOKIE, customerActivityCookie, isCustomerInactive } from "@/lib/customer-activity";
import { getSecurityHeaders } from "@/lib/security-headers";
import { supabaseAuthConfig } from "@/lib/supabase/env";

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const adminRoute = pathname.startsWith("/b/admin") || pathname.startsWith("/api/admin");
  let response = NextResponse.next({ request: req });

  // Customer sessions use a separate Supabase cookie and never grant admin access.
  // Refresh SSR tokens before server components/actions read the session. Guests carry no
  // customer cookie, so they skip this work entirely.
  const authConfig = !adminRoute && hasCustomerSessionCookie(req) ? supabaseAuthConfig() : null;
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
    const now = Date.now();
    if (isCustomerInactive(req.cookies.get(CUSTOMER_ACTIVITY_COOKIE)?.value, now)) {
      // 24 hours without activity: end the session before any page or API reads it.
      try {
        await supabase.auth.signOut({ scope: "local" });
      } catch {
        // Revocation is best effort; the cookies are cleared below regardless.
      }
      const expired = sessionCookieNames(req);
      for (const name of expired) req.cookies.delete(name);
      req.cookies.delete(CUSTOMER_ACTIVITY_COOKIE);
      response = NextResponse.next({ request: req });
      for (const name of [...expired, CUSTOMER_ACTIVITY_COOKIE]) response.cookies.set(name, "", { path: "/", maxAge: 0 });

      if (req.method === "GET" && signedInPage(pathname)) {
        const url = req.nextUrl.clone();
        url.pathname = "/account/login";
        url.search = "";
        url.searchParams.set("expired", "1");
        if (pathname === "/checkout") url.searchParams.set("next", "/checkout");
        const toLogin = NextResponse.redirect(url);
        for (const cookie of response.cookies.getAll()) toLogin.cookies.set(cookie);
        return toLogin;
      }
      return response;
    }

    let signedIn = false;
    try {
      const { data } = await supabase.auth.getClaims();
      signedIn = Boolean(data?.claims);
    } catch {
      // An Auth outage must not take the storefront offline. Account and checkout
      // routes still verify the user server-side before returning private data.
    }
    if (signedIn) {
      const activity = customerActivityCookie(now);
      response.cookies.set(activity.name, activity.value, activity.options);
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

function hasCustomerSessionCookie(req: NextRequest) {
  return sessionCookieNames(req).length > 0;
}

/** Supabase stores the session in chunked cookies named "<CUSTOMER_AUTH_COOKIE>", ".0", ".1"… */
function sessionCookieNames(req: NextRequest) {
  return req.cookies
    .getAll()
    .map((cookie) => cookie.name)
    .filter((name) => name === CUSTOMER_AUTH_COOKIE || name.startsWith(`${CUSTOMER_AUTH_COOKIE}.`));
}

function signedInPage(pathname: string) {
  return pathname === "/checkout" || (pathname.startsWith("/account") && !pathname.startsWith("/account/login") && !pathname.startsWith("/account/register") && !pathname.startsWith("/account/recover"));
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
  // Every page and API, so any visit counts as activity for the 24-hour timeout. Static files,
  // product images and the Paystack webhook (server-to-server, no customer cookie) are skipped.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/images|api/paystack/webhook|.*\\.(?:png|jpg|jpeg|gif|webp|avif|svg|ico|txt|xml|webmanifest)$).*)"],
};
