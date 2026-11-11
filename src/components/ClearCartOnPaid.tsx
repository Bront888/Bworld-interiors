"use client";

import { useEffect, useRef } from "react";
import { useCart } from "./CartProvider";
import { recordInterest } from "@/lib/interests";

/** Empties the cart once an order is confirmed paid. Renders nothing. */
export default function ClearCartOnPaid() {
  const { clear, ready, lines } = useCart();
  const done = useRef(false);
  useEffect(() => {
    if (!ready || done.current) return;
    done.current = true;
    // Remember what was bought (on this device only) so the shop can suggest related pieces.
    for (const l of lines) recordInterest(l.slug, l.category ?? "", "buy");
    clear();
  }, [ready, clear, lines]);
  return null;
}
