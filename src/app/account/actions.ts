"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { consumeCustomerAuthAttempt } from "@/lib/customer-auth-rate-limit";
import { passwordProblem, PASSWORD_MAX } from "@/lib/password";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseAuthConfigured, siteOrigin } from "@/lib/supabase/env";

export type CustomerAuthState = { error?: string; message?: string };
const SIGN_IN_FAILED: CustomerAuthState = { error: "We couldn't sign you in. Check your details and verify your email." };
const TEMPORARY: CustomerAuthState = { error: "Customer accounts are temporarily unavailable. Please try again shortly." };
const RECOVERY_MESSAGE: CustomerAuthState = { message: "If an account can be recovered, we'll send instructions to that email address." };

function diagnostic(error: unknown) {
  if (error && typeof error === "object" && "code" in error && typeof error.code === "string") return error.code;
  return error instanceof Error ? error.name : "unknown";
}

function validEmail(email: string) {
  return email.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function customerSignInAction(_previous: CustomerAuthState, formData: FormData): Promise<CustomerAuthState> {
  let signedIn = false;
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
    signedIn = true;
  } catch (error) {
    console.error("[customer-auth] sign-in unavailable", diagnostic(error));
    return TEMPORARY;
  }
  if (signedIn) redirect("/account");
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
    const phoneDigits = phone.replace(/\D/g, "").length;
    if (name.length < 2 || name.length > 100 || !validEmail(email) || phone.length > 20 || phoneDigits < 7 || phoneDigits > 15 || password.length > PASSWORD_MAX || passwordProblem(password, email)) {
      return { error: "Check your name, email, phone number, and password requirements, then try again." };
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name, phone },
        emailRedirectTo: `${siteOrigin()}/auth/callback?next=/account`,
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
  } catch (error) {
    console.error("[customer-auth] sign-out unavailable", diagnostic(error));
  }
  redirect("/");
}
