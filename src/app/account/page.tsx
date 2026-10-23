import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getCustomer } from "@/lib/customer-auth";
import { isSupabaseAuthConfigured } from "@/lib/supabase/env";
import { naira } from "@/lib/config";
import { customerSignOutAction } from "./actions";

export const metadata: Metadata = { title: "Your account" };
export const dynamic = "force-dynamic";

type AccountOrder = { reference: string; status: string; total: number; createdAt: Date; items: unknown };
function itemSummary(items: unknown) {
  if (!Array.isArray(items)) return "Order details";
  const names = items.flatMap((item) => item && typeof item === "object" && "name" in item && typeof item.name === "string" ? [item.name] : []);
  return names.length ? names.slice(0, 3).join(", ") : "Order details";
}

export default async function CustomerAccountPage() {
  if (!isSupabaseAuthConfigured()) return <main className="container account-shell"><section className="glass panel account-card"><h1 className="display">Customer accounts are not configured</h1><p className="muted">You can still shop and check out as a guest. Account features will be available after Supabase Auth is configured.</p></section></main>;
  const customer = await getCustomer();
  if (!customer) redirect("/account/login");
  const prisma = getDb();

  const orders = await prisma.$queryRaw<AccountOrder[]>`
    SELECT "reference", "status", "total", "createdAt", "items"
    FROM "Order"
    WHERE "customerId" = ${customer.id}
    ORDER BY "createdAt" DESC
    LIMIT 50
  `;

  return <main className="container account-shell account-wide">
    <section className="glass panel account-heading">
      <div><p className="eyebrow">Your Bworld account</p><h1 className="display">Hello{customer.name ? `, ${customer.name}` : ""}</h1><p className="muted">{customer.email}</p></div>
      <form action={customerSignOutAction}><button className="btn btn-ghost">Sign out</button></form>
    </section>
    <section className="section account-orders">
      <div className="section-head"><div><h2 className="display">Your orders</h2><p className="muted">Only orders placed while signed in to this account appear here.</p></div></div>
      {orders.length === 0 ? <div className="glass panel empty"><p>You don’t have any account orders yet.</p></div> : <div className="account-order-list">{orders.map((order) => <article className="glass panel account-order" key={order.reference}>
        <div><p className="eyebrow">{new Date(order.createdAt).toLocaleDateString("en-NG", { dateStyle: "medium" })}</p><h3 className="card-title">{itemSummary(order.items)}</h3><p className="muted small">Reference {order.reference}</p></div>
        <div className="account-order-meta"><span className="pill">{order.status.toLowerCase()}</span><strong>{naira(order.total)}</strong></div>
      </article>)}</div>}
    </section>
  </main>;
}
