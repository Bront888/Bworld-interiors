// Customer details captured at sign-up and used only to pre-fill checkout.
// They live in Supabase user metadata, which the customer controls, so they are
// convenience values: always re-validated by /api/checkout and never trusted for access.

import { NIGERIAN_STATES } from "./config";

export type CustomerProfile = {
  name: string;
  phone: string;
  address: string;
  city: string;
  state: string;
};

export const PROFILE_LIMITS = { name: 100, phone: 20, address: 200, city: 80 } as const;

function text(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  return trimmed.length <= max ? trimmed : "";
}

/** Read sign-up metadata safely; anything missing, oversized or invalid becomes "". */
export function profileFromMetadata(metadata: unknown): CustomerProfile {
  const m = metadata && typeof metadata === "object" ? (metadata as Record<string, unknown>) : {};
  const state = text(m.state, 40);
  return {
    name: text(m.full_name, PROFILE_LIMITS.name),
    phone: text(m.phone, PROFILE_LIMITS.phone),
    address: text(m.address, PROFILE_LIMITS.address),
    city: text(m.city, PROFILE_LIMITS.city),
    state: (NIGERIAN_STATES as readonly string[]).includes(state) ? state : "",
  };
}

export type OptionalAddress = { address: string; city: string; state: string };

/** Validate the optional sign-up address fields. Each may be blank; filled ones must be sensible. */
export function validateOptionalAddress(input: OptionalAddress): string | null {
  const { address, city, state } = input;
  if (address && (address.length < 5 || address.length > PROFILE_LIMITS.address)) return "Enter a delivery address of at least 5 characters, or leave it blank.";
  if (city.length > PROFILE_LIMITS.city) return "City / area is too long.";
  if (state && !(NIGERIAN_STATES as readonly string[]).includes(state)) return "Choose a state from the list, or leave it blank.";
  return null;
}
