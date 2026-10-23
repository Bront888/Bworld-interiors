import type { Metadata } from "next";
import Link from "next/link";
import { WHATSAPP_SLOW_NOTE, whatsappEnabled, whatsappLink } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Store information",
  description: "Contact, delivery, returns, privacy and terms information for Bworld Interiors.",
};

const sections = [
  { id: "delivery", title: "Delivery" },
  { id: "returns", title: "Returns and refunds" },
  { id: "privacy", title: "Privacy" },
  { id: "terms", title: "Terms of service" },
];

export default function StoreInformationPage() {
  return (
    <section className="section">
      <p className="eyebrow">Bworld Interiors</p>
      <h1 className="display">Store information</h1>
      <p className="lead" style={{ marginTop: 10 }}>
        Some business details are still being confirmed. The notes below are temporary placeholders, not final store policies.
        Please confirm any details that affect your order with our team before payment.
      </p>

      <nav className="glass panel store-info-nav" aria-label="Store information sections">
        <ul>
          <li><a href="#contact">Contact</a></li>
          {sections.map((section) => <li key={section.id}><a href={`#${section.id}`}>{section.title}</a></li>)}
        </ul>
      </nav>

      <div className="store-info-sections">
        <section className="glass panel store-info-section" id="contact">
          <h2 className="display">Contact</h2>
          <p className="muted">
            For product, delivery or order questions, contact the team. A WhatsApp enquiry is not a confirmed order;
            staff must confirm availability, delivery and payment details.
          </p>
          {whatsappEnabled ? (
            <a className="btn btn-primary" href={whatsappLink("Hello Bworld Interiors, I have a question about a product or order.")} target="_blank" rel="noopener noreferrer">
              Chat with us on WhatsApp
            </a>
          ) : (
            <p className="notice" role="status">Our contact channel is being updated. Please check back shortly.</p>
          )}
          {whatsappEnabled && <p className="muted small">{WHATSAPP_SLOW_NOTE}</p>}
        </section>

        <section className="glass panel store-info-section" id="delivery">
          <h2 className="display">Delivery</h2>
          <p className="muted">
            The delivery amount shown in your cart and checkout is the current site configuration. Final delivery coverage,
            timing and any location-specific details have not yet been confirmed by the business owner. Ask us to confirm
            them before paying.
          </p>
        </section>

        <section className="glass panel store-info-section" id="returns">
          <h2 className="display">Returns and refunds</h2>
          <p className="muted">
            The store’s return, exchange, cancellation and refund terms are awaiting owner confirmation. Contact us before
            placing an order to confirm the current terms that apply.
          </p>
        </section>

        <section className="glass panel store-info-section" id="privacy">
          <h2 className="display">Privacy</h2>
          <p className="muted">
            A complete privacy notice is being prepared. Bworld Interiors uses customer details to support account,
            checkout, order fulfilment and customer-service flows. Information about retention, privacy requests and
            service providers is pending owner review.
          </p>
        </section>

        <section className="glass panel store-info-section" id="terms">
          <h2 className="display">Terms of service</h2>
          <p className="muted">
            Full terms are awaiting owner confirmation. Online orders are subject to the details shown at checkout and
            payment verification. WhatsApp messages are requests only; an order is not confirmed until staff replies
            with availability, delivery and payment details.
          </p>
        </section>
      </div>

      <p className="muted small store-info-backlink">
        Looking for products? <Link href="/shop">Continue shopping</Link>.
      </p>
    </section>
  );
}
