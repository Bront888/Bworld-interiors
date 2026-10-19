import Link from "next/link";
import type { Metadata } from "next";
import { listAdminOrders } from "@/lib/admin-orders";
import { naira } from "@/lib/config";

export const metadata: Metadata = { title: "Orders" };
export const dynamic = "force-dynamic";

type Params = Promise<{ q?: string; payment?: string; fulfillment?: string }>;

export default async function AdminOrders({ searchParams }: { searchParams: Params }) {
  const filters = await searchParams;
  const orders = await listAdminOrders(filters);
  return <>
    <div className="section-head"><div><h1 className="display">Orders</h1><p className="muted">Search and manage customer orders. Payment and fulfilment are tracked separately.</p></div></div>
    <form className="glass panel admin-order-filters" action="/b/admin/orders" method="get">
      <label className="field">Search by reference, customer, email or phone<input name="q" defaultValue={filters.q ?? ""} maxLength={120} /></label>
      <label className="field">Payment<select name="payment" defaultValue={filters.payment ?? ""}><option value="">All payment statuses</option><option value="PENDING">Pending</option><option value="PAID">Paid</option><option value="FAILED">Failed</option></select></label>
      <label className="field">Fulfilment<select name="fulfillment" defaultValue={filters.fulfillment ?? ""}><option value="">All fulfilment statuses</option><option value="UNFULFILLED">Unfulfilled</option><option value="PROCESSING">Processing</option><option value="FULFILLED">Fulfilled</option><option value="CANCELLED">Cancelled</option></select></label>
      <button className="btn btn-primary" type="submit">Search</button>
    </form>
    <p className="muted small admin-order-count">Showing {orders.length}{orders.length === 100 ? "+ (newest first)" : ""}</p>
    {orders.length === 0 ? <div className="glass panel empty"><h2 className="display">No matching orders</h2><p className="muted">Try changing the search or status filters.</p></div> : <ul className="admin-list">{orders.map((order) => <li key={order.id} className="glass admin-order-row">
      <div className="admin-order-main"><Link href={`/b/admin/orders/${encodeURIComponent(order.reference)}`} className="admin-row-title">{order.reference}</Link><p className="muted small">{order.customerName} · {order.email}</p><p className="muted small"><time dateTime={order.createdAt.toISOString()}>{order.createdAt.toLocaleString("en-NG")}</time></p></div>
      <span className={`status status-${order.status.toLowerCase()}`}>Payment: {order.status}</span><span className="admin-order-fulfillment">Fulfilment: {order.fulfillmentStatus.replaceAll("_", " ")}</span><b>{naira(order.total)}</b>
    </li>)}</ul>}
  </>;
}
