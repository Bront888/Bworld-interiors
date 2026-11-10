import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getDb } from "@/lib/db";
import { verifyTransaction } from "@/lib/paystack";
import { isFailedPaystackPayment, isSuccessfulPaystackPayment } from "@/lib/payment-integrity";
import { markOrderFailed, markOrderPaid, type OrderItem } from "@/lib/orders";
import ClearCartOnPaid from "@/components/ClearCartOnPaid";
import PaymentStatusRefresher from "@/components/PaymentStatusRefresher";
import { naira } from "@/lib/config";
import { whatsappEnabled, whatsappLink } from "@/lib/whatsapp";
import { getCustomer } from "@/lib/customer-auth";
import { normaliseReference } from "@/lib/order-reference";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your order", robots: { index: false } };

type Params = Promise<{ reference: string }>;

export default async function OrderPage({ params }: { params: Params }) {
  const prisma = getDb();
  const reference = normaliseReference(decodeURIComponent((await params).reference));
  if (reference.length > 80) notFound();

  // References are short and readable, so they are not secrets: the server checks that the
  // signed-in customer owns the order. Anyone else gets "not found", which reveals nothing
  // about whether the reference exists. Staff view orders in the admin dashboard.
  const customer = await getCustomer();
  if (!customer) redirect(`/account/login?next=${encodeURIComponent(`/order/${reference}`)}`);
  let order = await prisma.order.findUnique({ where: { reference } });
  if (!order || order.customerId !== customer.id) notFound();

  // A browser redirect is only a prompt to verify. Match all provider fields before
  // changing the order state; mismatches remain pending for later reconciliation.
  if (order.status === "PENDING") {
    try {
      const tx = await verifyTransaction(reference);
      if (isSuccessfulPaystackPayment(order.reference, order.total, tx)) {
        order = (await markOrderPaid(reference, tx)) ?? order;
      } else if (isFailedPaystackPayment(order.reference, order.total, tx)) {
        await markOrderFailed(reference);
        order = (await prisma.order.findUnique({ where: { reference } })) ?? order;
      }
    } catch {
      console.error("[order] payment verification failed");
    }
  }

  const items = order.items as unknown as OrderItem[];
  const paid = order.status === "PAID";
  const failed = order.status === "FAILED";
  const help = "Hello Bworld Interiors, my order reference is " + order.reference + ".";

  return (
    <section className="section">
      {paid && <ClearCartOnPaid />}
      <div className="glass panel order-card">
        <span className={"status status-" + order.status.toLowerCase()}>
          {paid ? "Payment received" : failed ? "Payment not completed" : "Awaiting payment confirmation"}
        </span>
        <h1 className="display">
          {paid ? "Thank you!" : failed ? "That payment didn't go through" : "Almost there…"}
        </h1>
        <p className="lead">
          {paid
            ? "Your order is confirmed. We'll contact you shortly to arrange delivery."
            : failed
              ? "No money was taken for this order. You can try again from your cart."
              : "We haven't received confirmation from Paystack yet. If you were charged and this doesn't update within a few minutes, message us with your reference."}
        </p>
        {!paid && !failed && <PaymentStatusRefresher />}
        <p className="muted small">
          Reference: <b>{order.reference}</b>
        </p>
        <ul className="mini-lines">
          {items.map((item) => (
            <li key={[item.slug, item.size, item.color].join("-")}>
              <span>
                {item.qty} × {item.name}
                {(item.size || item.color) && <small> ({[item.size, item.color].filter(Boolean).join(", ")})</small>}
              </span>
              <b>{naira(item.unitPrice * item.qty)}</b>
            </li>
          ))}
        </ul>
        <dl className="totals">
          <div><dt>Items</dt><dd>{naira(order.subtotal)}</dd></div>
          <div><dt>Delivery</dt><dd>{order.deliveryFee === 0 ? "Free" : naira(order.deliveryFee)}</dd></div>
          <div className="grand"><dt>Total</dt><dd>{naira(order.total)}</dd></div>
        </dl>
        <p className="muted small">Delivery details are on file. Our team will contact you to arrange delivery.</p>
        <div className="hero-actions">
          <Link href={failed ? "/cart" : "/shop"} className="btn btn-primary">
            {failed ? "Back to cart" : "Continue shopping"}
          </Link>
          {whatsappEnabled && (
            <a className="btn btn-ghost" href={whatsappLink(help)} target="_blank" rel="noopener noreferrer">
              Message us on WhatsApp
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
