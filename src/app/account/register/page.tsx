import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CustomerRegisterForm } from "@/components/account/AuthForms";
import { getCustomer, safeCustomerDestination } from "@/lib/customer-auth";
import { isSupabaseAuthConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Create an account" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ next?: string }> };

export default async function AccountRegisterPage({ searchParams }: Props) {
  const next = safeCustomerDestination((await searchParams).next);
  if (await getCustomer()) redirect(next);
  return <main className="container account-shell">
    <section className="glass panel account-card">
      <CustomerRegisterForm configured={isSupabaseAuthConfigured()} next={next} />
    </section>
  </main>;
}
