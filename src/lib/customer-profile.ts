// Customer details captured at sign-up and used only to pre-fill checkout.
// They live in Supabase user metadata, which the customer controls, so they are
// convenience values: always re-validated by /api/checkout and never trusted for access.

import { NIGERIAN_STATES } from "./config";
import { isTownOfState } from "./nigeria-lgas";

export type CustomerProfile = {
  name: string;
  phone: string;
  address: string;
  city: string;
  town: string;
  state: string;
};

// "city" is the free-typed area; "town" is the LGA picked from the state's dropdown.
export const PROFILE_LIMITS = { name: 100, phone: 20, address: 200, city: 60 } as const;

function text(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  return trimmed.length <= max ? trimmed : "";
}

/** Read sign-up metadata safely; anything missing, oversized or invalid becomes "". */
export function profileFromMetadata(metadata: unknown): CustomerProfile {
  const m = metadata && typeof metadata === "object" ? (metadata as Record<string, unknown>) : {};
  const state = (NIGERIAN_STATES as readonly string[]).includes(text(m.state, 40)) ? text(m.state, 40) : "";
  const town = text(m.town, 60);
  return {
    name: text(m.full_name, PROFILE_LIMITS.name),
    phone: text(m.phone, PROFILE_LIMITS.phone),
    address: text(m.address, PROFILE_LIMITS.address),
    city: text(m.city, PROFILE_LIMITS.city),
    town: state && isTownOfState(state, town) ? town : "",
    state,
  };
}

export type OptionalAddress = { address: string; city: string; town: string; state: string };

/** Validate the optional sign-up address fields. Each may be blank; filled ones must be sensible. */
export function validateOptionalAddress(input: OptionalAddress): string | null {
  const { address, city, town, state } = input;
  if (address && (address.length < 5 || address.length > PROFILE_LIMITS.address)) return "Enter a delivery address of at least 5 characters, or leave it blank.";
  if (city.length > PROFILE_LIMITS.city) return "Your area is too long.";
  if (state && !(NIGERIAN_STATES as readonly string[]).includes(state)) return "Choose a state from the list, or leave it blank.";
  if (town && !(state && isTownOfState(state, town))) return "Choose a town that belongs to the selected state, or leave it blank.";
  return null;
}
