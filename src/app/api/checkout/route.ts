import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { getDb } from "@/lib/db";
import { initializeTransaction, paystackKeyKind, syncPaystackCustomer } from "@/lib/paystack";
import { markOrderFailed, type OrderItem } from "@/lib/orders";
import { newOrderReference } from "@/lib/order-reference";
import { getActiveProductsBySlug } from "@/lib/catalogue";
import { isValidColor, unitPriceFor } from "@/lib/products";
import { deliveryFor, NIGERIAN_STATES } from "@/lib/config";
import { isTownOfState } from "@/lib/nigeria-lgas";
import { getCustomer } from "@/lib/customer-auth";
import { consumeCheckoutAttempt } from "@/lib/checkout-rate-limit";

export const dynamic = "force-dynamic";

type RecordValue = Record<string, unknown>;
type WantedItem = { slug: string; size: string | null; color: string | null; qty: number };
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

function sameItems(saved: Prisma.JsonValue, requested: WantedItem[]) {
  if (!Array.isArray(saved) || saved.length !== requested.length) return false;
  return saved.every((value, index) => {
    if (!isRecord(value)) return false;
    const item = requested[index];
    return value.slug === item.slug && (value.size ?? null) === item.size &&
      (value.color ?? null) === item.color && value.qty === item.qty;
  });
}

function sameRequest(
  order: {
    customerId: string | null; customerName: string; email: string; phone: string; address: string;
    city: string; state: string; note: string | null; items: Prisma.JsonValue;
  },
  customer: CheckoutCustomer,
  items: WantedItem[],
  ownerId: string,
) {
  return order.customerId === ownerId && order.customerName === customer.name && order.email === customer.email &&
    order.phone === customer.phone && order.address === customer.address &&
    order.city === customer.city && order.state === customer.state &&
    order.note === customer.note && sameItems(order.items, items);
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
  const prisma = getDb();
  try {
    if (!(await consumeCheckoutAttempt(req.headers))) {
      return bad("Too many checkout attempts. Please wait before trying again.", 429, "rate_limited");
    }
  } catch {
    console.error("[checkout] rate limiter unavailable");
    return bad("Checkout is temporarily unavailable. Please try again shortly.", 503, "rate_limit_unavailable");
  }

  // Every order must belong to a signed-in, email-verified customer (owner requirement,
  // 2026-11-06). Checked before reading the body, so anonymous requests do no work.
  const customerAccount = await getCustomer();
  if (!customerAccount) {
    return bad("Please sign in or create an account to place your order.", 401, "sign_in_required");
  }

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
  const area = field(c.city, 60);
  const town = field(c.town, 60);
  const state = field(c.state, 40);
  const note = c.note === undefined || c.note === null ? "" : field(c.note, 500);
  if (name === null || email === null || phone === null || address === null || area === null || town === null || state === null || note === null) {
    return bad("One or more delivery fields are invalid.");
  }
  // The order stores one "city" value: the customer's typed area followed by their town (LGA).
  const customer: CheckoutCustomer = { name, email, phone, address, city: area && town ? `${area}, ${town}` : "", state, note: note || null };
  if (customer.name.length < 2) return bad("Please enter your full name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) return bad("Please enter a valid email address.");
  const phoneDigits = customer.phone.replace(/\D/g, "").length;
  if (phoneDigits < 7 || phoneDigits > 15) return bad("Please enter a valid phone number.");
  if (customer.address.length < 5) return bad("Please enter your delivery address.");
  if (!NIGERIAN_STATES.includes(customer.state)) return bad("Please select your state.");
  if (!town || !isTownOfState(customer.state, town)) return bad("Please select your town from the list for your state.");
  if (!area) return bad("Please type your area, so our rider can find you.");

  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 40) {
    return bad("Your cart is empty or contains too many items.");
  }

  // Validate the request shape and combine duplicate variants before looking up live prices.
  const wanted: WantedItem[] = [];
  const itemIndexes = new Map<string, number>();
  for (const candidate of body.items) {
    if (!isRecord(candidate)) return bad("Your cart contains an invalid item. Please review your cart.");
    const raw = candidate;
    if ((raw.size !== undefined && raw.size !== null && typeof raw.size !== "string") ||
        (raw.color !== undefined && raw.color !== null && typeof raw.color !== "string")) {
      return bad("Your cart contains an invalid variant selection. Please review your cart.");
    }
    const qty = raw.qty;
    if (typeof raw.slug !== "string" || !raw.slug || typeof qty !== "number" || !Number.isInteger(qty) || qty < 1 || qty > 20) {
      return bad("One of the items in your cart is no longer available. Please review your cart.");
    }
    const item: WantedItem = {
      slug: raw.slug.slice(0, 120),
      size: typeof raw.size === "string" ? raw.size : null,
      color: typeof raw.color === "string" ? raw.color : null,
      qty,
    };
    const key = JSON.stringify([item.slug, item.size, item.color]);
    const priorIndex = itemIndexes.get(key);
    if (priorIndex === undefined) {
      itemIndexes.set(key, wanted.length);
      wanted.push(item);
    } else {
      const combinedQty = wanted[priorIndex].qty + qty;
      if (combinedQty > 20) return bad("A product variant cannot exceed 20 items. Please review your cart.");
      wanted[priorIndex].qty = combinedQty;
    }
  }

  // A replay returns the original payment link even if catalogue prices have changed
  // since the first request. The idempotency key is bound to customer and selections.
  try {
    const existing = await prisma.order.findUnique({ where: { checkoutIdempotencyKey: idempotencyKey } });
    if (existing) {
      return existingOrderResponse(existing, sameRequest(existing, customer, wanted, customerAccount.id));
    }
  } catch (err) {
    console.error("[checkout] could not check request key", err);
    return bad("We couldn't check your order. Please try again shortly.", 500);
  }

  let products: Awaited<ReturnType<typeof getActiveProductsBySlug>>;
  try {
    products = await getActiveProductsBySlug(wanted.map((item) => item.slug));
  } catch (err) {
    console.error("[checkout] could not load products", err);
    return bad("We couldn't check product availability. Please try again shortly.", 500);
  }

  const items: OrderItem[] = [];
  for (const item of wanted) {
    const product = products.get(item.slug);
    if (!product) return bad("One of the items in your cart is no longer available. Please review your cart.");
    const unitPrice = unitPriceFor(product, item.size);
    if (unitPrice === null || !isValidColor(product, item.color)) {
      return bad("Please re-select a valid size and colour for an item in your cart.");
    }
    items.push({ slug: product.slug, name: product.name, size: item.size, color: item.color, unitPrice, qty: item.qty });
  }

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const deliveryFee = deliveryFor(subtotal);
  const total = subtotal + deliveryFee;

  // Short references (e.g. BW-7K3QX9) can occasionally collide; retry with a fresh one.
  // A unique-constraint error is a replay only when an order already holds this request key.
  let reference = "";
  for (let attempt = 1; ; attempt++) {
    reference = newOrderReference();
    try {
      await prisma.order.create({
        data: {
          reference, checkoutIdempotencyKey: idempotencyKey,
          // Owner is written in the same insert, so no order can exist without its account.
          customerId: customerAccount.id,
          customerName: customer.name, email: customer.email, phone: customer.phone,
          address: customer.address, city: customer.city, state: customer.state,
          note: customer.note, items: items as unknown as Prisma.InputJsonValue,
          subtotal, deliveryFee, total,
        },
      });
      break;
    } catch (error) {
      if (isRecord(error) && error.code === "P2002") {
        const duplicate = await prisma.order.findUnique({ where: { checkoutIdempotencyKey: idempotencyKey } });
        if (duplicate) return existingOrderResponse(duplicate, sameRequest(duplicate, customer, wanted, customerAccount.id));
        if (attempt < 5) continue;
      }
      console.error("[checkout] order persistence failed");
      return bad("We couldn't save your order. Please try again shortly.", 500);
    }
  }

  try {
    const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
    try {
      await syncPaystackCustomer({ email: customer.email, name: customer.name, phone: customer.phone });
    } catch {
      console.error("[checkout] Paystack customer sync failed");
    }
    const tx = await initializeTransaction({
      email: customer.email, amountKobo: total * 100, reference,
      callbackUrl: origin.replace(/\/$/, "") + "/order/" + reference,
    });
    await prisma.order.update({ where: { reference }, data: { authorizationUrl: tx.authorization_url } });
    return NextResponse.json({ authorizationUrl: tx.authorization_url, reference });
  } catch (err) {
    // Paystack's reason and the key type only; never the key itself or customer details.
    console.error("[checkout] payment initialization failed", {
      reason: err instanceof Error ? err.message : String(err),
      keyKind: paystackKeyKind(),
    });
    try {
      await markOrderFailed(reference);
    } catch {
      console.error("[checkout] could not mark failed payment attempt");
    }
    return bad("We couldn't start your payment. Please try again, or order on WhatsApp.", 502, "payment_initialization_failed");
  }
}
