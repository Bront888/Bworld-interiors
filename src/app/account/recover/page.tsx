import type { Metadata } from "next";
import Link from "next/link";
import { CustomerRecoveryForm } from "@/components/account/AuthForms";
import { isSupabaseAuthConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Recover your account" };

export default function AccountRecoveryPage() {
  return <main className="container account-shell">
    <section className="glass panel account-card">
      <p className="eyebrow">Account help</p>
      <h1 className="display">Reset your password</h1>
      <p className="muted">Enter your email and we’ll send a secure recovery link if an account can be recovered.</p>
      {!isSupabaseAuthConfigured() && <p className="error" role="status">Password recovery is not configured yet. Guest checkout is still available.</p>}
      <CustomerRecoveryForm />
      <p className="small muted"><Link href="/account/login">← Back to sign in</Link></p>
    </section>
  </main>;
}
