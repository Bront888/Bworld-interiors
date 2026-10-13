"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from "react";
import { getProduct, isValidColor, unitPriceFor } from "@/lib/products";

export type CartLine = {
  key: string; // slug|size|color
  slug: string;
  name: string;
  size?: string | null;
  color?: string | null;
  unitPrice: number;
  qty: number;
};

type Action =
  | { type: "hydrate"; lines: CartLine[] }
  | { type: "add"; line: CartLine }
  | { type: "qty"; key: string; qty: number }
  | { type: "remove"; key: string }
  | { type: "clear" };

export const MAX_CART_LINE_QTY = 20;
const STORAGE_KEY = "bworld-cart-v1";

export const lineKey = (slug: string, size?: string | null, color?: string | null) =>
  [slug, size ?? "", color ?? ""].join("|");

const clampQty = (qty: number) =>
  Number.isFinite(qty) ? Math.max(1, Math.min(MAX_CART_LINE_QTY, Math.trunc(qty))) : 1;

/**
 * Treat browser storage as untrusted and refresh saved lines against the current
 * catalogue. This removes deleted products/variants and prevents stale prices
 * or edited names from lingering in the cart after a catalogue update.
 */
function normalizeSavedLines(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return [];

  const normalized: CartLine[] = [];
  for (const candidate of value) {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) continue;
    const raw = candidate as Record<string, unknown>;
    if (
      typeof raw.slug !== "string" ||
      (raw.size !== undefined && raw.size !== null && typeof raw.size !== "string") ||
      (raw.color !== undefined && raw.color !== null && typeof raw.color !== "string") ||
      typeof raw.qty !== "number" ||
      !Number.isInteger(raw.qty) ||
      raw.qty < 1
    ) continue;

    const product = getProduct(raw.slug);
    if (!product) continue;

    const size = typeof raw.size === "string" ? raw.size : null;
    const color = typeof raw.color === "string" ? raw.color : null;
    const unitPrice = unitPriceFor(product, size);
    if (unitPrice === null || !isValidColor(product, color)) continue;
    const savedQty = Math.min(MAX_CART_LINE_QTY, raw.qty);

    const key = lineKey(product.slug, size, color);
    const existing = normalized.find((line) => line.key === key);
    if (existing) {
      existing.qty = clampQty(existing.qty + savedQty);
    } else {
      normalized.push({
        key,
        slug: product.slug,
        name: product.name,
        size,
        color,
        unitPrice,
        qty: savedQty,
      });
    }
  }

  return normalized;
}

function reducer(state: CartLine[], action: Action): CartLine[] {
  switch (action.type) {
    case "hydrate":
      return action.lines;
    case "add": {
      const existing = state.find((l) => l.key === action.line.key);
      if (existing) {
        return state.map((l) =>
          l.key === existing.key ? { ...l, qty: clampQty(l.qty + action.line.qty) } : l,
        );
      }
      return [...state, { ...action.line, qty: clampQty(action.line.qty) }];
    }
    case "qty":
      return state.map((l) => (l.key === action.key ? { ...l, qty: clampQty(action.qty) } : l));
    case "remove":
      return state.filter((l) => l.key !== action.key);
    case "clear":
      return [];
  }
}

type CartContextValue = {
  lines: CartLine[];
  ready: boolean;
  count: number;
  subtotal: number;
  add: (line: CartLine) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, dispatch] = useReducer(reducer, []);
  const [ready, setReady] = useState(false);

  // Load saved cart after mount (avoids server/client hydration mismatch).
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        dispatch({ type: "hydrate", lines: normalizeSavedLines(parsed) });
      }
    } catch {
      /* storage unavailable: start with an empty cart */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      /* ignore */
    }
  }, [lines, ready]);

  const add = useCallback((line: CartLine) => dispatch({ type: "add", line }), []);
  const setQty = useCallback((key: string, qty: number) => dispatch({ type: "qty", key, qty }), []);
  const remove = useCallback((key: string) => dispatch({ type: "remove", key }), []);
  const clear = useCallback(() => dispatch({ type: "clear" }), []);

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      ready,
      count: lines.reduce((n, l) => n + l.qty, 0),
      subtotal: lines.reduce((n, l) => n + l.qty * l.unitPrice, 0),
      add,
      setQty,
      remove,
      clear,
    }),
    [lines, ready, add, setQty, remove, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
