"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCart, lineKey } from "./CartProvider";
import { recordInterest } from "@/lib/interests";
import { MAX_QTY } from "@/lib/cart";
import ProductVisual from "./ProductVisual";
import { naira } from "@/lib/config";
import { isValidColor, unitPriceFor, type Product } from "@/lib/products";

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
    const remainingQty = MAX_QTY - existingQty;
    if (remainingQty < qty) {
      setFeedback(
        remainingQty === 0
          ? `Maximum ${MAX_QTY} of this variant is already in your cart.`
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
      category: product.category,
      image: product.images[0] ?? null,
      colorHex: selectedColor?.hex ?? null,
    });
    recordInterest(product.slug, product.category, "cart");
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

  return (
    <div className="product-layout">
      <ProductVisual
        category={product.category}
        image={product.images[0]}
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
          <button type="button" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} disabled={qty >= MAX_QTY} aria-label="Increase quantity">+</button>
        </div>

        <div className="order-choice">
          <p className="order-choice-title">Choose how to continue</p>

          <button type="button" className="btn btn-primary btn-block" onClick={addToCart} disabled={!ready || !validSelection}>
            {!ready ? "Preparing cart…" : "Add to cart · keep shopping"}
          </button>

          <button type="button" className="btn btn-ghost btn-block" onClick={orderOnline} disabled={!ready || !validSelection}>
            Continue to order · {unitPrice === null ? "—" : naira(unitPrice * qty)}
          </button>

          <Link href="/shop" className="btn btn-ghost btn-block">
            Get back to the shop and keep browsing
          </Link>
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
