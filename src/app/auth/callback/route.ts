import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeCustomerDestination } from "@/lib/customer-auth-utils";
import { customerActivityCookie } from "@/lib/customer-activity";
import { isSupabaseAuthConfigured, siteOrigin } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const destination = safeCustomerDestination(request.nextUrl.searchParams.get("next"));
  const fail = () => {
    const response = NextResponse.redirect(new URL("/account/login?auth=link-invalid", siteOrigin()));
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  };

  if (!isSupabaseAuthConfigured()) return fail();
  const code = request.nextUrl.searchParams.get("code");
  if (!code || code.length > 2048) return fail();

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return fail();

    const response = NextResponse.redirect(new URL(destination, siteOrigin()));
    // Email confirmation and recovery links create a session: start the inactivity clock.
    const activity = customerActivityCookie(Date.now());
    response.cookies.set(activity.name, activity.value, activity.options);
    if (destination === "/account/update-password") {
      response.cookies.set("bworld-customer-recovery", "1", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
        maxAge: 15 * 60,
      });
    }
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  } catch {
    return fail();
  }
}
