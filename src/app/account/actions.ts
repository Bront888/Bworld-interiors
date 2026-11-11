"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { consumeCustomerAuthAttempt } from "@/lib/customer-auth-rate-limit";
import { CUSTOMER_ACTIVITY_COOKIE, customerActivityCookie } from "@/lib/customer-activity";
import { safeCustomerDestination } from "@/lib/customer-auth-utils";
import { validateOptionalAddress } from "@/lib/customer-profile";
import { passwordProblem, PASSWORD_MAX } from "@/lib/password";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseAuthConfigured, siteOrigin } from "@/lib/supabase/env";

export type CustomerAuthState = { error?: string; message?: string };
const SIGN_IN_FAILED: CustomerAuthState = { error: "We couldn't sign you in. Check your details and verify your email." };
const TEMPORARY: CustomerAuthState = { error: "Customer accounts are temporarily unavailable. Please try again shortly." };
const RECOVERY_MESSAGE: CustomerAuthState = { message: "Dear customer, Kindly check your email for recovery instructions." };

function diagnostic(error: unknown) {
  if (error && typeof error === "object" && "code" in error && typeof error.code === "string") return error.code;
  return error instanceof Error ? error.name : "unknown";
}

function validEmail(email: string) {
  return email.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/** Start the 24-hour inactivity clock for a session that was just created. */
async function startActivityClock() {
  const { name, value, options } = customerActivityCookie(Date.now());
  (await cookies()).set(name, value, options);
}

export async function customerSignInAction(_previous: CustomerAuthState, formData: FormData): Promise<CustomerAuthState> {
  let signedIn = false;
  const destination = safeCustomerDestination(String(formData.get("next") ?? ""));
  try {
    if (!isSupabaseAuthConfigured()) return TEMPORARY;
    if (!(await consumeCustomerAuthAttempt(await headers(), "login"))) return { error: "Too many attempts. Please wait before trying again." };

    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const password = String(formData.get("password") ?? "");
    if (!validEmail(email) || !password || password.length > PASSWORD_MAX) return SIGN_IN_FAILED;

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user?.email_confirmed_at) {
      if (data.session) await supabase.auth.signOut({ scope: "local" });
      return SIGN_IN_FAILED;
    }
    await startActivityClock();
    signedIn = true;
  } catch (error) {
    console.error("[customer-auth] sign-in unavailable", diagnostic(error));
    return TEMPORARY;
  }
  if (signedIn) redirect(destination);
  return SIGN_IN_FAILED;
}

export async function customerRegisterAction(_previous: CustomerAuthState, formData: FormData): Promise<CustomerAuthState> {
  const generic = { message: "If registration succeeds, check your inbox for an email verification link." };
  try {
    if (!isSupabaseAuthConfigured()) return TEMPORARY;
    if (!(await consumeCustomerAuthAttempt(await headers(), "register"))) return generic;

    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const phone = String(formData.get("phone") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const address = String(formData.get("address") ?? "").trim();
    const city = String(formData.get("city") ?? "").trim();
    const town = String(formData.get("town") ?? "").trim();
    const state = String(formData.get("state") ?? "").trim();
    const destination = safeCustomerDestination(String(formData.get("next") ?? ""));
    if (name.length < 2 || name.length > 100 || !validEmail(email) || !/^\d{11}$/.test(phone) || password.length > PASSWORD_MAX || passwordProblem(password, email)) {
      return { error: "Check your name, email, phone number, and password requirements, then try again." };
    }
    const addressProblem = validateOptionalAddress({ address, city, town, state });
    if (addressProblem) return { error: addressProblem };

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // Optional address fields are stored only when filled, to pre-fill checkout.
        data: { full_name: name, phone, ...(address && { address }), ...(city && { city }), ...(town && { town }), ...(state && { state }) },
        emailRedirectTo: `${siteOrigin()}/auth/callback?next=${encodeURIComponent(destination)}`,
      },
    });
    if (error) {
      console.error("[customer-auth] registration unavailable", diagnostic(error));
      return generic;
    }
    if (data.session && !data.user?.email_confirmed_at) {
      await supabase.auth.signOut({ scope: "local" });
      return { error: "Email confirmation must be enabled before customer sign-in can be used." };
    }
    return generic;
  } catch (error) {
    console.error("[customer-auth] registration unavailable", diagnostic(error));
    return generic;
  }
}

export async function customerRecoveryAction(_previous: CustomerAuthState, formData: FormData): Promise<CustomerAuthState> {
  try {
    if (!isSupabaseAuthConfigured()) return RECOVERY_MESSAGE;
    if (!(await consumeCustomerAuthAttempt(await headers(), "recover"))) return RECOVERY_MESSAGE;

    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    if (!validEmail(email)) return RECOVERY_MESSAGE;

    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${siteOrigin()}/auth/callback?next=/account/update-password`,
    });
    if (error) console.error("[customer-auth] recovery request unavailable", diagnostic(error));
    return RECOVERY_MESSAGE;
  } catch (error) {
    console.error("[customer-auth] recovery request unavailable", diagnostic(error));
    return RECOVERY_MESSAGE;
  }
}

export async function customerUpdatePasswordAction(_previous: CustomerAuthState, formData: FormData): Promise<CustomerAuthState> {
  try {
    if (!isSupabaseAuthConfigured()) return TEMPORARY;
    const password = String(formData.get("password") ?? "");
    const confirmation = String(formData.get("confirmation") ?? "");
    if (password !== confirmation) return { error: "The passwords do not match." };
    if (passwordProblem(password)) return { error: `Use a password with at least 10 characters, up to ${PASSWORD_MAX}.` };

    const store = await cookies();
    if (store.get("bworld-customer-recovery")?.value !== "1") return { error: "Open the password recovery link from your email first." };
    const supabase = await createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user?.email_confirmed_at) return { error: "This recovery link is invalid or has expired. Request a new one." };

    const { error } = await supabase.auth.updateUser({ password });
    if (error) return { error: "We couldn't update your password. Request a new recovery link and try again." };
    await supabase.auth.signOut({ scope: "global" });
    store.delete("bworld-customer-recovery");
  } catch (error) {
    console.error("[customer-auth] password update unavailable", diagnostic(error));
    return TEMPORARY;
  }
  redirect("/account/login?updated=1");
}

export async function customerSignOutAction() {
  try {
    if (isSupabaseAuthConfigured()) {
      const supabase = await createClient();
      await supabase.auth.signOut({ scope: "local" });
    }
    (await cookies()).delete(CUSTOMER_ACTIVITY_COOKIE);
  } catch (error) {
    console.error("[customer-auth] sign-out unavailable", diagnostic(error));
  }
  redirect("/shop");
}
