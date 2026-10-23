// WhatsApp ordering helpers. Set NEXT_PUBLIC_WHATSAPP_NUMBER in .env.
// Accept Nigerian national format (08012345678), local format without the 0
// (8012345678), or international format (+2348012345678).

export function normalizeWhatsappNumber(value: string | undefined): string {
  const digits = (value ?? "").replace(/\D/g, "");
  if (digits.length === 13 && digits.startsWith("234")) return digits;
  if (digits.length === 11 && digits.startsWith("0")) return `234${digits.slice(1)}`;
  if (digits.length === 10) return `234${digits}`;
  return "";
}

export const WHATSAPP_NUMBER = normalizeWhatsappNumber(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER);
export const whatsappEnabled = WHATSAPP_NUMBER.length > 0;

export function whatsappLinkFor(number: string | undefined, message: string): string {
  const normalized = normalizeWhatsappNumber(number);
  if (!normalized) return "";
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function whatsappLink(message: string): string {
  return whatsappLinkFor(WHATSAPP_NUMBER, message);
}

/** Shown wherever customers can choose between paying online and ordering on WhatsApp. */
export const WHATSAPP_SLOW_NOTE =
  "Please note: WhatsApp replies may be delayed because orders are handled manually. Your order is not confirmed until we reply and confirm availability, delivery and payment details.";
