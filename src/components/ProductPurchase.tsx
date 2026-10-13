"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MAX_CART_LINE_QTY, useCart, lineKey } from "./CartProvider";
import ProductVisual from "./ProductVisual";
import { naira } from "@/lib/config";
import { isValidColor, unitPriceFor, type Product } from "@/lib/products";
import { whatsappEnabled, whatsappLink, WHATSAPP_SLOW_NOTE } from "@/lib/whatsapp";

export default function ProductPurchase({ product }: { product: Product }) {
  const router = useRouter();
  const { add, lines, ready } = useCart();
  const [size, setSize] = useState<string | null>(product.sizes?.[0]?.label ?? null);
  const [color, setColor] = useState<string | null>(product.colors?.[0]?.name ?? null);
  const [qty, setQty] = useState(1);
  const [feedback, setFeedback] = useState<string | null>(null);

  const unitPrice = unitPriceFor(product, size);
  const validSelection = unitPrice !== null && isValidColor(product, color);
  const selectedColor = product.colors?.find((c) => c.name === color);

  function addLine() {
    if (!ready || unitPrice === null || !validSelection) return false;
    const key = lineKey(product.slug, size, color);
    const existingQty = lines.find((line) => line.key === key)?.qty ?? 0;
    const remainingQty = MAX_CART_LINE_QTY - existingQty;
    if (remainingQty < qty) {
      setFeedback(
        remainingQty === 0
          ? `Maximum ${MAX_CART_LINE_QTY} of this variant is already in your cart.`
          : `You can add ${remainingQty} more of this variant. Adjust the quantity or cart before ordering.`,
      );
      return false;
    }
    add({
      key,
      slug: product.slug,
      name: product.name,
      size,
      color,
      unitPrice,
      qty,
    });
    setFeedback("Added to cart.");
    return true;
  }

  function addToCart() {
    if (!addLine()) return;
    window.setTimeout(() => setFeedback(null), 2200);
  }

  function orderOnline() {
    if (!ready || !validSelection) return;
    if (!addLine()) return;
    router.push("/checkout");
  }

  const waMessage = [
    "Hello Bworld Interiors, I'd like to order:",
    `• ${product.name}${size ? ` (${size})` : ""}${color ? `, ${color}` : ""} × ${qty}`,
    `Price: ${unitPrice === null ? "Unavailable" : naira(unitPrice * qty)}`,
    "",
    "Please confirm availability and delivery.",
  ].join("\n");

  return (
    <div className="product-layout">
      <ProductVisual
        category={product.category}
        tones={product.tones}
        image={product.image}
        alt={product.name}
        tint={selectedColor?.hex}
        className="product-hero"
      />

      <div className="glass panel product-panel">
        <h1 className="display product-title">{product.name}</h1>
        <p className="product-price">{unitPrice === null ? "Select a valid size" : naira(unitPrice)}</p>
        <p className="lead">{product.blurb}</p>

        {product.sizes && (
          <fieldset className="field-group">
            <legend>Size</legend>
            <div className="chips">
              {product.sizes.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  className={`chip ${size === s.label ? "is-active" : ""}`}
                  aria-pressed={size === s.label}
                  onClick={() => setSize(s.label)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {product.colors && (
          <fieldset className="field-group">
            <legend>
              Colour: <b>{color}</b>
            </legend>
            <div className="swatches">
              {product.colors.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  className={`swatch ${color === c.name ? "is-active" : ""}`}
                  style={{ background: c.hex }}
                  aria-label={c.name}
                  aria-pressed={color === c.name}
                  onClick={() => setColor(c.name)}
                />
              ))}
            </div>
          </fieldset>
        )}

        <div className="stepper stepper-lg" role="group" aria-label="Quantity">
          <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity">−</button>
          <span aria-live="polite">{qty}</span>
          <button type="button" onClick={() => setQty((q) => Math.min(MAX_CART_LINE_QTY, q + 1))} disabled={qty >= MAX_CART_LINE_QTY} aria-label="Increase quantity">+</button>
        </div>

        <div className="order-choice">
          <p className="order-choice-title">How would you like to order?</p>

          <button type="button" className="btn btn-primary btn-block" onClick={orderOnline} disabled={!ready || !validSelection}>
            Order online · {unitPrice === null ? "—" : naira(unitPrice * qty)}
          </button>
          <p className="muted small">Pay by card, transfer or USSD. Confirmed instantly.</p>

          {whatsappEnabled && validSelection && (
            <>
              <a className="btn btn-ghost btn-block" href={whatsappLink(waMessage)} target="_blank" rel="noopener noreferrer">
                Order on WhatsApp
              </a>
              <p className="muted small">{WHATSAPP_SLOW_NOTE}</p>
            </>
          )}

          <button type="button" className="link-btn" onClick={addToCart} disabled={!ready || !validSelection}>
            {!ready ? "Preparing cart…" : "Or add to cart and keep shopping"}
          </button>
          {feedback && <p className="muted small" role="status" aria-live="polite">{feedback}</p>}
        </div>

        <ul className="detail-list">
          {product.details.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
