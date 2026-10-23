import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import LoginForm from "@/components/admin/LoginForm";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  if (await getAdmin()) redirect("/b/admin");

  return (
    <div className="admin-shell admin-login">
      <div className="glass panel admin-login-card">
        <p className="eyebrow">Bworld Interiors</p>
        <h1 className="display">Admin sign in</h1>
        <LoginForm />
      </div>
    </div>
  );
}
