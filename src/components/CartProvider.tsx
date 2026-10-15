"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { lineKey, MAX_QTY, type CartLine } from "@/lib/cart";

type Action =
  | { type: "hydrate"; lines: CartLine[] }
  | { type: "reconcile"; checked: string[]; lines: CartLine[] }
  | { type: "add"; line: CartLine }
  | { type: "qty"; key: string; qty: number }
  | { type: "remove"; key: string }
  | { type: "clear" };

const STORAGE_KEY = "bworld-cart-v1";

export { lineKey };
export type { CartLine };

const optString = (v: unknown) => (typeof v === "string" ? v : null);

/**
 * Browser storage is untrusted, and the catalogue now lives in the database, so
 * the browser cannot judge whether a product still exists or what it costs.
 * This only checks the *shape* of saved lines; prices, names and availability
 * are then refreshed from the server (see reconcile). Checkout independently
 * re-validates everything, so nothing here is ever trusted for payment.
 */
function normalizeSavedLines(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return [];

  const normalized: CartLine[] = [];
  for (const candidate of value.slice(0, 40)) {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) continue;
    const raw = candidate as Record<string, unknown>;
    if (
      typeof raw.slug !== "string" ||
      typeof raw.name !== "string" ||
      (raw.size !== undefined && raw.size !== null && typeof raw.size !== "string") ||
      (raw.color !== undefined && raw.color !== null && typeof raw.color !== "string") ||
      typeof raw.unitPrice !== "number" ||
      !Number.isFinite(raw.unitPrice) ||
      typeof raw.qty !== "number" ||
      !Number.isInteger(raw.qty) ||
      raw.qty < 1 ||
      raw.qty > MAX_QTY
    ) continue;

    const size = optString(raw.size);
    const color = optString(raw.color);
    const key = lineKey(raw.slug, size, color);
    const existing = normalized.find((line) => line.key === key);
    if (existing) {
      existing.qty = Math.min(MAX_QTY, existing.qty + raw.qty);
    } else {
      normalized.push({
        key,
        slug: raw.slug,
        name: raw.name,
        size,
        color,
        unitPrice: raw.unitPrice,
        qty: raw.qty,
        category: typeof raw.category === "string" ? raw.category : undefined,
        image: optString(raw.image),
        colorHex: optString(raw.colorHex),
      });
    }
  }

  return normalized;
}

function reducer(state: CartLine[], action: Action): CartLine[] {
  switch (action.type) {
    case "hydrate":
      return action.lines;
    case "reconcile": {
      // Apply the server's view of lines we asked about. Lines the user added
      // while the request was in flight were not checked, so they are left alone.
      const checked = new Set(action.checked);
      const fresh = new Map(action.lines.map((l) => [l.key, l]));
      const next: CartLine[] = [];
      for (const line of state) {
        if (!checked.has(line.key)) {
          next.push(line);
          continue;
        }
        const update = fresh.get(line.key);
        if (update) next.push({ ...update, qty: line.qty }); // unavailable lines are dropped
      }
      return next;
    }
    case "add": {
      const existing = state.find((l) => l.key === action.line.key);
      if (existing) {
        return state.map((l) =>
          l.key === existing.key ? { ...action.line, qty: Math.min(MAX_QTY, l.qty + action.line.qty) } : l,
        );
      }
      return [...state, { ...action.line, qty: Math.min(MAX_QTY, action.line.qty) }];
    }
    case "qty":
      return state
        .map((l) => (l.key === action.key ? { ...l, qty: Math.min(MAX_QTY, action.qty) } : l))
        .filter((l) => l.qty > 0);
    case "remove":
      return state.filter((l) => l.key !== action.key);
    case "clear":
      return [];
  }
}

type CartContextValue = {
  lines: CartLine[];
  ready: boolean;
  /** True once the server has confirmed current prices/availability for the saved cart. */
  verified: boolean;
  /** Names of items that were removed because they are no longer for sale. */
  removedNames: string[];
  count: number;
  subtotal: number;
  add: (line: CartLine) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  /** Re-check the cart against the live catalogue (prices, availability). */
  refresh: () => Promise<void>;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, dispatch] = useReducer(reducer, []);
  const [ready, setReady] = useState(false);
  const [verified, setVerified] = useState(false);
  const [removedNames, setRemovedNames] = useState<string[]>([]);
  const linesRef = useRef<CartLine[]>([]);
  linesRef.current = lines;

  const refresh = useCallback(async () => {
    const current = linesRef.current;
    if (current.length === 0) {
      setVerified(true);
      return;
    }
    const checked = current.map((l) => l.key);
    try {
      const res = await fetch("/api/cart/reconcile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: current.map((l) => ({ slug: l.slug, size: l.size ?? null, color: l.color ?? null, qty: l.qty })),
        }),
      });
      if (!res.ok) return; // keep the saved cart; checkout re-validates anyway
      const data = (await res.json()) as { lines?: CartLine[] };
      if (!Array.isArray(data.lines)) return;
      const keptKeys = new Set(data.lines.map((l) => l.key));
      setRemovedNames(current.filter((l) => !keptKeys.has(l.key)).map((l) => l.name));
      dispatch({ type: "reconcile", checked, lines: data.lines });
      const checkedSet = new Set(checked);
      const hasUncheckedLines = linesRef.current.some((line) => !checkedSet.has(line.key));
      setVerified(!hasUncheckedLines);
      if (hasUncheckedLines) void refresh();
    } catch {
      /* offline or server error: keep the saved cart */
    }
  }, []);

  // Load saved cart after mount (avoids server/client hydration mismatch).
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        const restored = normalizeSavedLines(parsed);
        linesRef.current = restored;
        dispatch({ type: "hydrate", lines: restored });
      }
    } catch {
      /* storage unavailable: start with an empty cart */
    }
    setReady(true);
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      /* ignore */
    }
  }, [lines, ready]);

  const add = useCallback((line: CartLine) => {
    setVerified(false);
    dispatch({ type: "add", line });
  }, []);
  const setQty = useCallback((key: string, qty: number) => {
    setVerified(false);
    dispatch({ type: "qty", key, qty });
  }, []);
  const remove = useCallback((key: string) => dispatch({ type: "remove", key }), []);
  const clear = useCallback(() => dispatch({ type: "clear" }), []);

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      ready,
      verified,
      removedNames,
      count: lines.reduce((n, l) => n + l.qty, 0),
      subtotal: lines.reduce((n, l) => n + l.qty * l.unitPrice, 0),
      add,
      setQty,
      remove,
      clear,
      refresh,
    }),
    [lines, ready, verified, removedNames, add, setQty, remove, clear, refresh],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
