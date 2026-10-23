// Store-wide settings. Delivery values are configurable placeholders until the
// business owner confirms the final delivery policy.

export const STORE_NAME = "Bworld Interiors";

function configuredNaira(value: string | undefined, fallback: number) {
  if (value === undefined || !/^\d+$/.test(value)) return fallback;
  const amount = Number(value);
  return Number.isSafeInteger(amount) ? amount : fallback;
}

/** Flat delivery fee in Naira. Override with NEXT_PUBLIC_DELIVERY_FEE. */
export const DELIVERY_FEE = configuredNaira(process.env.NEXT_PUBLIC_DELIVERY_FEE, 3500);

/** Subtotal at or above which delivery is free. Set NEXT_PUBLIC_FREE_DELIVERY_OVER=0 to disable. */
export const FREE_DELIVERY_OVER = configuredNaira(process.env.NEXT_PUBLIC_FREE_DELIVERY_OVER, 75000);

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
