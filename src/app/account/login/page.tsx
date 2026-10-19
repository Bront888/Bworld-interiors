import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CustomerSignInForm } from "@/components/account/AuthForms";
import { getCustomer } from "@/lib/customer-auth";
import { isSupabaseAuthConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Customer sign in" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ updated?: string }> };

export default async function AccountLoginPage({ searchParams }: Props) {
  if (await getCustomer()) redirect("/account");
  const { updated } = await searchParams;
  return <main className="container account-shell">
    <section className="glass panel account-card">
      <p className="eyebrow">Your Bworld account</p>
      <h1 className="display">Welcome back</h1>
      <p className="muted">Sign in to see orders placed while signed in. Guest orders stay separate.</p>
      {updated === "1" && <p className="notice" role="status">Your password was updated. Sign in with your new password.</p>}
      {!isSupabaseAuthConfigured() && <p className="error" role="status">Customer sign-in is not configured yet. Add the Supabase Auth settings locally to enable accounts.</p>}
      <CustomerSignInForm />
      <p className="small muted">New here? <Link href="/account/register">Create an account</Link></p>
    </section>
  </main>;
}
