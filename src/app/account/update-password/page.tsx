import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CustomerUpdatePasswordForm } from "@/components/account/AuthForms";
import { getCustomer } from "@/lib/customer-auth";

export const metadata: Metadata = { title: "Choose a new password" };
export const dynamic = "force-dynamic";

export default async function AccountUpdatePasswordPage() {
  if (!(await getCustomer())) redirect("/account/recover");
  return <main className="container account-shell">
    <section className="glass panel account-card">
      <p className="eyebrow">Secure your account</p>
      <h1 className="display">Choose a new password</h1>
      <p className="muted">Use a password you have not used on another site.</p>
      <CustomerUpdatePasswordForm />
      <p className="small muted"><Link href="/account">Cancel and return to your account</Link></p>
    </section>
  </main>;
}
