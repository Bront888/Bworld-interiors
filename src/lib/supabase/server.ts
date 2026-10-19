import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { CUSTOMER_AUTH_COOKIE } from "../auth-cookie-names";
import { supabaseAuthConfig } from "./env";

export async function createClient() {
  const config = supabaseAuthConfig();
  if (!config) throw new Error("Customer authentication is not configured.");

  const cookieStore = await cookies();
  return createServerClient(config.url, config.key, {
    cookieOptions: {
      name: CUSTOMER_AUTH_COOKIE,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // Server Components cannot write cookies; middleware refreshes them.
        }
      },
    },
    auth: { flowType: "pkce", autoRefreshToken: false, detectSessionInUrl: false },
  });
}
