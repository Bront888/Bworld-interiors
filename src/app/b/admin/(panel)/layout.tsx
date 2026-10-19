import type { Metadata } from "next";
import Link from "next/link";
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
          <span aria-hidden="true" className="admin-logo" />
          <span className="pill">Admin</span>
        </Link>
        <nav className="admin-nav" aria-label="Admin">
          <Link href="/b/admin/products">Products</Link>
          <Link href="/b/admin/orders">Orders</Link>
          <Link href="/b/admin/account">Account</Link>
          <Link href="/" target="_blank">
            View shop ↗
          </Link>
        </nav>
        <form action={logoutAction} className="admin-user">
          <span className="muted small">{admin.email}</span>
          <button type="submit" className="btn btn-ghost admin-signout" aria-label="Sign out" title="Sign out">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M10 17l5-5-5-5M15 12H3" />
              <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
            </svg>
            <span className="admin-signout-label">Sign out</span>
          </button>
        </form>
      </header>
      <main className="admin-main">{children}</main>
    </div>
  );
}
