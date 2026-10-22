import type { Metadata } from "next";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { AddAdminForm, ChangePasswordForm } from "@/components/admin/AccountForms";

export const metadata: Metadata = { title: "Account" };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const admin = await requireAdmin();
  const prisma = getDb();
  const admins = await prisma.adminUser.findMany({
    select: { id: true, email: true, name: true, lastLoginAt: true },
    orderBy: { createdAt: "asc" },
  });

  return (
    <>
      <div className="section-head">
        <div>
          <h1 className="display">Account</h1>
          <p className="muted">Signed in as {admin.email}</p>
        </div>
      </div>

      <div className="admin-two">
        <ChangePasswordForm />
        <AddAdminForm />
      </div>

      <section className="section">
        <h2 className="display admin-title">Admins</h2>
        <ul className="admin-list">
          {admins.map((a) => (
            <li key={a.id} className="glass admin-row">
              <div className="admin-row-main">
                <b>{a.name || a.email}</b>
                <p className="muted small">
                  {a.name ? `${a.email} · ` : ""}
                  {a.lastLoginAt ? `last signed in ${a.lastLoginAt.toLocaleDateString("en-GB")}` : "never signed in"}
                </p>
              </div>
              {a.id === admin.id && <span className="status status-paid">You</span>}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
