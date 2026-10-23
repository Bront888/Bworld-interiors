import Link from "next/link";
import type { Metadata } from "next";
import { adminStats } from "@/lib/admin-catalogue";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const stats = await adminStats();

  return (
    <>
      <div className="section-head">
        <div>
          <h1 className="display">Dashboard</h1>
          <p className="muted">Manage what your shop sells.</p>
        </div>
        <Link href="/b/admin/products/new" className="btn btn-primary">
          + Add a product
        </Link>
      </div>

      <div className="stat-grid">
        <Link href="/b/admin/products?status=ACTIVE" className="glass panel stat">
          <b>{stats.active}</b>
          <span>For sale</span>
        </Link>
        <Link href="/b/admin/products?status=ARCHIVED" className="glass panel stat">
          <b>{stats.archived}</b>
          <span>Archived</span>
        </Link>
        <Link href="/b/admin/orders?payment=PAID" className="glass panel stat">
          <b>{stats.paid}</b>
          <span>Paid orders</span>
        </Link>
        <Link href="/b/admin/orders?payment=PENDING" className="glass panel stat">
          <b>{stats.pending}</b>
          <span>Awaiting payment</span>
        </Link>
      </div>

      {stats.active === 0 && (
        <div className="glass panel empty admin-gap">
          <h2 className="display">Your shop is empty</h2>
          <p className="muted">Customers can&apos;t buy anything yet. Add your first product with photos, sizes, colours and prices.</p>
          <Link href="/b/admin/products/new" className="btn btn-primary">
            Add your first product
          </Link>
        </div>
      )}
    </>
  );
}
