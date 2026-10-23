import type { Metadata } from "next";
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
      <CustomerRegisterForm configured={isSupabaseAuthConfigured()} />
    </section>
  </main>;
}
