"use client";

import { useEffect, useState } from "react";
import ProductCard from "./ProductCard";
import { loadEvents, rankForYou } from "@/lib/interests";
import type { Product } from "@/lib/products";

/** A "Picked for you" row built from this device's own browsing and buying. Hidden until there is something to show. */
export default function PickedForYou({ products }: { products: Product[] }) {
  const [picks, setPicks] = useState<Product[]>([]);

  useEffect(() => {
    setPicks(rankForYou(products, loadEvents(), 4));
  }, [products]);

  if (picks.length === 0) return null;
  return (
    <section className="picked-for-you" aria-labelledby="picked-for-you-title">
      <div className="section-head">
        <div>
          <h2 id="picked-for-you-title" className="display">Picked for you</h2>
          <p className="muted small">Based on what you&apos;ve looked at and bought on this device.</p>
        </div>
      </div>
      <div className="product-grid">
        {picks.map((p) => <ProductCard key={p.slug} product={p} />)}
      </div>
    </section>
  );
}
