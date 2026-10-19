import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CustomerRegisterForm } from "@/components/account/AuthForms";
import { getCustomer } from "@/lib/customer-auth";
import { isSupabaseAuthConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Create an account" };
export const dynamic = "force-dynamic";

export default async function AccountRegisterPage() {
  if (await getCustomer()) redirect("/account");
  return <main className="container account-shell">
    <section className="glass panel account-card">
      <p className="eyebrow">A more personal shopping experience</p>
      <h1 className="display">Create your account</h1>
      <p className="muted">Verify your email to sign in and see future orders placed while signed in. Guest checkout remains available.</p>
      {!isSupabaseAuthConfigured() && <p className="error" role="status">Customer accounts are not configured yet. Guest checkout is still available.</p>}
      <CustomerRegisterForm />
      <Link href="/shop" className="btn btn-ghost btn-block">Continue shopping as a guest</Link>
      <p className="small muted">Already have an account? <Link href="/account/login">Sign in</Link></p>
    </section>
  </main>;
}
