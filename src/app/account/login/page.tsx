import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CustomerSignInForm } from "@/components/account/AuthForms";
import { getCustomer, safeCustomerDestination } from "@/lib/customer-auth";
import { isSupabaseAuthConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Customer sign in" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ updated?: string; expired?: string; next?: string }> };

export default async function AccountLoginPage({ searchParams }: Props) {
  const { updated, expired, next: rawNext } = await searchParams;
  const next = safeCustomerDestination(rawNext);
  if (await getCustomer()) redirect(next);
  const checkingOut = next === "/checkout";
  return <main className="container account-shell">
    <section className="glass panel account-card">
      <p className="eyebrow">Your Bworld account</p>
      <h1 className="display">{checkingOut ? "Let's get your order just right" : "Welcome back"}</h1>
      <p className="muted">{checkingOut
        ? "Take a breath, you're almost there. Signing in lets us tailor your choices to you, remember your delivery details and keep every order easy to track. Your cart is saved and waiting."
        : "Sign in to place orders and track the ones you've made."}</p>
      {expired === "1" && <p className="notice" role="status">You were signed out after 24 hours of inactivity. Please sign in again.</p>}
      {updated === "1" && <p className="notice" role="status">Your password was updated. Sign in with your new password.</p>}
      {!isSupabaseAuthConfigured() && <p className="error" role="status">Customer sign-in is not configured yet. Add the Supabase Auth settings locally to enable accounts.</p>}
      <CustomerSignInForm next={next} />
      <p className="small muted">New here? <Link href={`/account/register?next=${encodeURIComponent(next)}`}>Create an account</Link></p>
    </section>
  </main>;
}
