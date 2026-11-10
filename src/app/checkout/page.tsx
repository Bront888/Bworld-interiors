import type { Metadata } from "next";
import CheckoutForm from "@/components/CheckoutForm";
import { requireCustomer } from "@/lib/customer-auth";

export const metadata: Metadata = { title: "Checkout" };
// Depends on the signed-in customer, so never prerender or cache it.
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  // Every order belongs to an account (owner requirement, 2026-11-06). The cart is kept in
  // the browser, so it is still there after the customer signs in or confirms their email.
  const customer = await requireCustomer("/checkout");
  return (
    <section className="section">
      <div className="section-head">
        <h1 className="display">Checkout</h1>
      </div>
      <CheckoutForm prefill={{ ...customer.profile, email: customer.email }} />
    </section>
  );
}
