import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { initializeTransaction } from "@/lib/paystack";
import { markOrderFailed, type OrderItem } from "@/lib/orders";
import { getProduct, isValidColor, unitPriceFor } from "@/lib/products";
import { deliveryFor, NIGERIAN_STATES } from "@/lib/config";

export const dynamic = "force-dynamic";

type RecordValue = Record<string, unknown>;
const isRecord = (value: unknown): value is RecordValue =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const bad = (error: string, status = 400, code?: string) =>
  NextResponse.json({ error, ...(code ? { code } : {}) }, { status });
const field = (value: unknown, max: number): string | null => {
  if (typeof value !== "string" || value.length > max) return null;
  return value.trim();
};

type CheckoutCustomer = {
  name: string; email: string; phone: string; address: string;
  city: string; state: string; note: string | null;
};

function sameItems(saved: Prisma.JsonValue, current: OrderItem[]) {
  if (!Array.isArray(saved) || saved.length !== current.length) return false;
  return saved.every((value, index) => {
    if (!isRecord(value)) return false;
    const item = current[index];
    return value.slug === item.slug && value.name === item.name &&
      value.size === item.size && value.color === item.color &&
      value.unitPrice === item.unitPrice && value.qty === item.qty;
  });
}

function sameRequest(
  order: {
    customerName: string; email: string; phone: string; address: string;
    city: string; state: string; note: string | null; items: Prisma.JsonValue;
    subtotal: number; deliveryFee: number; total: number;
  },
  customer: CheckoutCustomer,
  items: OrderItem[],
  subtotal: number,
  deliveryFee: number,
  total: number,
) {
  return order.customerName === customer.name && order.email === customer.email &&
    order.phone === customer.phone && order.address === customer.address &&
    order.city === customer.city && order.state === customer.state &&
    order.note === customer.note && sameItems(order.items, items) &&
    order.subtotal === subtotal && order.deliveryFee === deliveryFee && order.total === total;
}

function existingOrderResponse(
  order: { reference: string; status: string; authorizationUrl: string | null },
  matches: boolean,
) {
  if (!matches) return bad("This checkout request was already used. Please submit again.", 409, "idempotency_key_reused");
  if (order.authorizationUrl) return NextResponse.json({ authorizationUrl: order.authorizationUrl, reference: order.reference });
  if (order.status === "FAILED") {
    return bad("The previous payment attempt failed. Please submit again to start a new attempt.", 409, "attempt_failed");
  }
  return bad("Your checkout is still being processed. Please retry shortly.", 409, "processing");
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return bad("Invalid request.");
  }
  if (!isRecord(body)) return bad("Invalid request.");

  const idempotencyKey = req.headers.get("idempotency-key")?.trim() ?? "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(idempotencyKey)) {
    return bad("Invalid checkout request. Please refresh and try again.");
  }

  if (!isRecord(body.customer)) return bad("Please review your delivery details.");
  const c = body.customer;
  const name = field(c.name, 100);
  const email = field(c.email, 120)?.toLowerCase() ?? null;
  const phone = field(c.phone, 20);
  const address = field(c.address, 200);
  const city = field(c.city, 80);
  const state = field(c.state, 40);
  const note = c.note === undefined || c.note === null ? "" : field(c.note, 500);
  if (name === null || email === null || phone === null || address === null || city === null || state === null || note === null) {
    return bad("One or more delivery fields are invalid.");
  }
  const customer: CheckoutCustomer = { name, email, phone, address, city, state, note: note || null };
  if (customer.name.length < 2) return bad("Please enter your full name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) return bad("Please enter a valid email address.");
  const phoneDigits = customer.phone.replace(/\D/g, "").length;
  if (phoneDigits < 7 || phoneDigits > 15) return bad("Please enter a valid phone number.");
  if (customer.address.length < 5) return bad("Please enter your delivery address.");
  if (!customer.city) return bad("Please enter your city or area.");
  if (!NIGERIAN_STATES.includes(customer.state)) return bad("Please select your state.");

  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 40) {
    return bad("Your cart is empty or contains too many items.");
  }

  const items: OrderItem[] = [];
  const itemIndexes = new Map<string, number>();
  for (const candidate of body.items) {
    if (!isRecord(candidate)) return bad("Your cart contains an invalid item. Please review your cart.");
    const raw = candidate;
    const product = typeof raw.slug === "string" ? getProduct(raw.slug) : undefined;
    const qty = raw.qty;
    if ((raw.size !== undefined && raw.size !== null && typeof raw.size !== "string") ||
        (raw.color !== undefined && raw.color !== null && typeof raw.color !== "string")) {
      return bad("Your cart contains an invalid variant selection. Please review your cart.");
    }
    const size = typeof raw.size === "string" ? raw.size : null;
    const color = typeof raw.color === "string" ? raw.color : null;
    if (!product || typeof qty !== "number" || !Number.isInteger(qty) || qty < 1 || qty > 20) {
      return bad("One of the items in your cart is no longer available. Please review your cart.");
    }
    const unitPrice = unitPriceFor(product, size);
    if (unitPrice === null || !isValidColor(product, color)) {
      return bad("Please re-select a valid size and colour for an item in your cart.");
    }

    const key = JSON.stringify([product.slug, size, color]);
    const priorIndex = itemIndexes.get(key);
    if (priorIndex === undefined) {
      itemIndexes.set(key, items.length);
      items.push({ slug: product.slug, name: product.name, size, color, unitPrice, qty });
    } else {
      const combinedQty = items[priorIndex].qty + qty;
      if (combinedQty > 20) return bad("A product variant cannot exceed 20 items. Please review your cart.");
      items[priorIndex].qty = combinedQty;
    }
  }

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const deliveryFee = deliveryFor(subtotal);
  const total = subtotal + deliveryFee;

  let order = await prisma.order.findUnique({ where: { checkoutIdempotencyKey: idempotencyKey } });
  if (order) return existingOrderResponse(order, sameRequest(order, customer, items, subtotal, deliveryFee, total));

  const reference = "BW-" + Date.now().toString(36).toUpperCase() + "-" +
    randomBytes(16).toString("hex").toUpperCase();
  try {
    order = await prisma.order.create({
      data: {
        reference, checkoutIdempotencyKey: idempotencyKey,
        customerName: customer.name, email: customer.email, phone: customer.phone,
        address: customer.address, city: customer.city, state: customer.state,
        note: customer.note, items: items as unknown as Prisma.InputJsonValue,
        subtotal, deliveryFee, total,
      },
    });
  } catch (error) {
    if (isRecord(error) && error.code === "P2002") {
      const duplicate = await prisma.order.findUnique({ where: { checkoutIdempotencyKey: idempotencyKey } });
      if (duplicate) return existingOrderResponse(duplicate, sameRequest(duplicate, customer, items, subtotal, deliveryFee, total));
    }
    console.error("[checkout] order persistence failed");
    return bad("We couldn't save your order. Please try again shortly.", 500);
  }

  try {
    const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
    const tx = await initializeTransaction({
      email: customer.email, amountKobo: total * 100, reference,
      callbackUrl: origin.replace(/\/$/, "") + "/order/" + reference,
    });
    await prisma.order.update({ where: { reference }, data: { authorizationUrl: tx.authorization_url } });
    return NextResponse.json({ authorizationUrl: tx.authorization_url, reference });
  } catch {
    console.error("[checkout] payment initialization failed");
    try {
      await markOrderFailed(reference);
    } catch {
      console.error("[checkout] could not mark failed payment attempt");
    }
    return bad("We couldn't start your payment. Please try again, or order on WhatsApp.", 502, "payment_initialization_failed");
  }
}
