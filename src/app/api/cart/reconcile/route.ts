import { NextResponse } from "next/server";
import { getActiveProductsBySlug } from "@/lib/catalogue";
import { isValidColor, unitPriceFor } from "@/lib/products";
import { lineKey, MAX_QTY, type CartLine } from "@/lib/cart";

export const dynamic = "force-dynamic";

/**
 * Takes the cart as the browser remembers it and returns the same lines with
 * current names, prices and photos. Lines for products that are archived,
 * deleted or no longer match a size/colour are simply left out.
 *
 * This is for display only. /api/checkout recomputes everything again.
 */
export async function POST(req: Request) {
  let body: { items?: unknown };
  try {
    body = (await req.json()) as { items?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!Array.isArray(body.items) || body.items.length > 40) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  type Wanted = { slug: string; size: string | null; color: string | null; qty: number };
  const wanted: Wanted[] = [];
  for (const candidate of body.items) {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) continue;
    const raw = candidate as Record<string, unknown>;
    if (typeof raw.slug !== "string" || typeof raw.qty !== "number" || !Number.isInteger(raw.qty)) continue;
    if (raw.qty < 1 || raw.qty > MAX_QTY) continue;
    if (raw.size != null && typeof raw.size !== "string") continue;
    if (raw.color != null && typeof raw.color !== "string") continue;
    wanted.push({
      slug: raw.slug.slice(0, 120),
      size: typeof raw.size === "string" ? raw.size : null,
      color: typeof raw.color === "string" ? raw.color : null,
      qty: raw.qty,
    });
  }

  try {
    const products = await getActiveProductsBySlug(wanted.map((w) => w.slug));
    const lines: CartLine[] = [];
    for (const w of wanted) {
      const product = products.get(w.slug);
      if (!product) continue;
      const unitPrice = unitPriceFor(product, w.size);
      if (unitPrice === null || !isValidColor(product, w.color)) continue;
      lines.push({
        key: lineKey(product.slug, w.size, w.color),
        slug: product.slug,
        name: product.name,
        size: w.size,
        color: w.color,
        unitPrice,
        qty: w.qty,
        category: product.category,
        image: product.images[0] ?? null,
        colorHex: product.colors?.find((c) => c.name === w.color)?.hex ?? null,
      });
    }
    return NextResponse.json({ lines });
  } catch (err) {
    console.error("[cart] reconcile failed", err);
    return NextResponse.json({ error: "Could not refresh the cart." }, { status: 500 });
  }
}
