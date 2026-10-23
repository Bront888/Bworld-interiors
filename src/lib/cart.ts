// Cart types and helpers shared by client components and server routes.
// (Kept out of CartProvider.tsx: server code cannot call functions exported
// from a "use client" module.)

export type CartLine = {
  key: string; // Stable identity for product + selected size + selected colour.
  slug: string;
  name: string;
  size?: string | null;
  color?: string | null;
  unitPrice: number;
  qty: number;
  // Display-only extras, refreshed from the server by /api/cart/reconcile.
  category?: string;
  image?: string | null;
  colorHex?: string | null;
};

export const MAX_QTY = 20;

export const lineKey = (slug: string, size?: string | null, color?: string | null) =>
  JSON.stringify([slug, size ?? null, color ?? null]);
