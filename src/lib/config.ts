// Store-wide settings.
//
// Delivery policy confirmed by the business owner on 2026-11-06: a flat ₦3,000 fee,
// free at or above a ₦60,000 subtotal. These defaults are the source of truth.
//
// The browser shows these values and the server charges them, so both must come from
// the same place. NEXT_PUBLIC_* values are baked into the browser bundle at BUILD time,
// while the Worker reads runtime vars. A runtime-only override therefore makes the cart
// show one total while Paystack charges another. Only override these at build time (for
// example in local .env files), never as Cloudflare runtime vars. tests/delivery.test.ts
// guards wrangler.jsonc against reintroducing runtime overrides.

export const STORE_NAME = "Bworld Interiors";

export const CONFIRMED_DELIVERY_FEE = 3000;
export const CONFIRMED_FREE_DELIVERY_OVER = 60000;

export function configuredNaira(value: string | undefined, fallback: number) {
  if (value === undefined || !/^\d+$/.test(value)) return fallback;
  const amount = Number(value);
  return Number.isSafeInteger(amount) ? amount : fallback;
}

/** Flat delivery fee in Naira. Build-time override: NEXT_PUBLIC_DELIVERY_FEE. */
export const DELIVERY_FEE = configuredNaira(process.env.NEXT_PUBLIC_DELIVERY_FEE, CONFIRMED_DELIVERY_FEE);

/** Subtotal at or above which delivery is free. Build-time override: NEXT_PUBLIC_FREE_DELIVERY_OVER (0 disables). */
export const FREE_DELIVERY_OVER = configuredNaira(process.env.NEXT_PUBLIC_FREE_DELIVERY_OVER, CONFIRMED_FREE_DELIVERY_OVER);

export const deliveryFor = (subtotal: number) =>
  subtotal <= 0 ? 0 : FREE_DELIVERY_OVER > 0 && subtotal >= FREE_DELIVERY_OVER ? 0 : DELIVERY_FEE;

export const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-US");

export const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno",
  "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT (Abuja)", "Gombe",
  "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos",
  "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto",
  "Taraba", "Yobe", "Zamfara",
];
