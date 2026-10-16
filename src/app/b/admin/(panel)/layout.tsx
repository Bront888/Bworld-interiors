import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { requireAdmin } from "@/lib/admin-auth";
import { logoutAction } from "./actions";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" } };
export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  // Real access control: redirects to the sign-in page unless the session is valid.
  const admin = await requireAdmin();

  return (
    <div className="admin-shell">
      <header className="glass admin-bar">
        <Link href="/b/admin" className="admin-brand" aria-label="Admin home">
          <Image src="/brand/Text-Logo-WhiteBG.svg" alt="Bworld Interiors" width={300} height={29} className="admin-logo" />
          <span className="pill">Admin</span>
        </Link>
        <nav className="admin-nav" aria-label="Admin">
          <Link href="/b/admin/products">Products</Link>
          <Link href="/b/admin/account">Account</Link>
          <Link href="/" target="_blank">
            View shop ↗
          </Link>
        </nav>
        <form action={logoutAction} className="admin-user">
          <span className="muted small">{admin.email}</span>
          <button type="submit" className="btn btn-ghost">
            Sign out
          </button>
        </form>
      </header>
      <main className="admin-main">{children}</main>
    </div>
  );
}
