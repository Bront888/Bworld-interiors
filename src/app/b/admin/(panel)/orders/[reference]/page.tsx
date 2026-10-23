import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getAdminOrder } from "@/lib/admin-orders";
import { naira } from "@/lib/config";
import type { OrderItem } from "@/lib/orders";
import FulfillmentControl from "@/components/admin/FulfillmentControl";

export const metadata: Metadata = { title: "Order details" };
export const dynamic = "force-dynamic";

function date(value: Date | null) { return value ? value.toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" }) : "—"; }

export default async function AdminOrderDetail({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const order = await getAdminOrder(reference);
  if (!order) notFound();
  const items = Array.isArray(order.items) ? order.items as unknown as OrderItem[] : [];
  return <>
    <nav className="crumbs"><Link href="/b/admin/orders">Orders</Link><span>/</span><span aria-current="page">{order.reference}</span></nav>
    <div className="section-head"><div><h1 className="display admin-order-title">Order details</h1><p className="muted">Reference: {order.reference}</p></div></div>
    <div className="admin-order-detail-grid">
      <section className="glass panel admin-order-section"><h2 className="display">Status</h2><dl className="admin-order-dl"><div><dt>Payment</dt><dd><span className={`status status-${order.status.toLowerCase()}`}>{order.status}</span></dd></div><div><dt>Fulfilment</dt><dd>{order.fulfillmentStatus.replaceAll("_", " ")}</dd></div><div><dt>Order placed</dt><dd>{date(order.createdAt)}</dd></div><div><dt>Paid</dt><dd>{date(order.paidAt)}</dd></div></dl><FulfillmentControl reference={order.reference} payment={order.status} current={order.fulfillmentStatus} /></section>
      <section className="glass panel admin-order-section"><h2 className="display">Customer and delivery</h2><dl className="admin-order-dl"><div><dt>Name</dt><dd>{order.customerName}</dd></div><div><dt>Email</dt><dd><a href={`mailto:${encodeURIComponent(order.email)}`}>{order.email}</a></dd></div><div><dt>Phone</dt><dd><a href={`tel:${encodeURIComponent(order.phone)}`}>{order.phone}</a></dd></div><div><dt>Address</dt><dd>{order.address}, {order.city}, {order.state}</dd></div>{order.note && <div><dt>Delivery note</dt><dd>{order.note}</dd></div>}</dl></section>
      <section className="glass panel admin-order-section"><h2 className="display">Items and total</h2><ul className="admin-order-items">{items.map((item, index) => <li key={`${item.slug}-${index}`}><span><b>{item.name}</b><small>{[item.size, item.color].filter(Boolean).join(" · ")} · Qty {item.qty}</small></span><b>{naira(item.unitPrice * item.qty)}</b></li>)}</ul><dl className="admin-order-dl admin-order-totals"><div><dt>Subtotal</dt><dd>{naira(order.subtotal)}</dd></div><div><dt>Delivery</dt><dd>{order.deliveryFee === 0 ? "Free" : naira(order.deliveryFee)}</dd></div><div><dt>Total</dt><dd><b>{naira(order.total)}</b></dd></div></dl></section>
      <section className="glass panel admin-order-section"><h2 className="display">Fulfilment history</h2>{order.fulfillmentEvents.length ? <ol className="admin-order-events">{order.fulfillmentEvents.map((event) => <li key={event.id}><b>{event.fromStatus.replaceAll("_", " ")} → {event.toStatus.replaceAll("_", " ")}</b><small>{date(event.createdAt)} · {event.adminUser.name || event.adminUser.email}</small></li>)}</ol> : <p className="muted">No fulfilment changes recorded.</p>}</section>
    </div>
  </>;
}
