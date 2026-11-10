import { randomInt } from "node:crypto";

// Short, readable order references such as "BW-7K3QX9" that customers can read out on
// WhatsApp or the phone (owner requirement, 2026-11-06).
//
// A short reference is NOT a secret. Every order belongs to an account, and the order page
// checks server-side that the signed-in customer owns the order before showing it, so being
// short is safe. Uniqueness is enforced by the database's unique index on Order.reference;
// /api/checkout retries with a fresh reference on the rare collision.

// No 0/O, 1/I/L: these are easy to misread or mistype.
export const REFERENCE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const REFERENCE_LENGTH = 6; // 31^6 ≈ 887 million combinations
export const REFERENCE_PATTERN = new RegExp(`^BW-[${REFERENCE_ALPHABET}]{${REFERENCE_LENGTH}}$`);

export function newOrderReference(): string {
  let code = "";
  for (let i = 0; i < REFERENCE_LENGTH; i++) code += REFERENCE_ALPHABET[randomInt(REFERENCE_ALPHABET.length)];
  return `BW-${code}`;
}

/** Normalise what a customer or staff member types: case and spaces don't matter. */
export function normaliseReference(input: string): string {
  return input.trim().toUpperCase().replace(/\s+/g, "");
}
