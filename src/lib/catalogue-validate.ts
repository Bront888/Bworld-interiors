// Write-time validation for admin product input. Pure (no DB, no server-only
// imports) so the same rules can be unit-tested and reused anywhere.
//
// These are the rules the old static catalogue enforced at startup; now that
// products are edited at runtime they must hold on every save.

import { categories, type ColorOption, type SizeOption } from "./products";

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

export const LIMITS = {
  name: 120,
  slug: 80,
  blurb: 400,
  detail: 200,
  details: 12,
  sizes: 12,
  colors: 16,
  label: 60,
  maxPrice: 100_000_000, // ₦100m: guards against typos like an extra zero or three
};

export type ProductInput = {
  slug: string;
  name: string;
  category: string;
  price: number;
  sizes: SizeOption[];
  colors: ColorOption[];
  blurb: string;
  details: string[];
  featured: boolean;
};

export type RawProductInput = {
  slug?: unknown;
  name?: unknown;
  category?: unknown;
  price?: unknown;
  sizes?: unknown;
  colors?: unknown;
  blurb?: unknown;
  details?: unknown;
  featured?: unknown;
};

export type ValidationResult = { ok: true; value: ProductInput } | { ok: false; errors: string[] };

export type ProductLifecycleStatus = "ACTIVE" | "ARCHIVED";

/** Parse untrusted JSON for the archive/restore endpoint without assuming an object. */
export function parseProductStatusBody(value: unknown): ProductLifecycleStatus | null {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return null;
  const status = (value as Record<string, unknown>).status;
  return status === "ACTIVE" || status === "ARCHIVED" ? status : null;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, LIMITS.slug)
    .replace(/-+$/g, "");
}

/** Parses "25000", "25,000" or "₦25,000" into a whole number of Naira, or null. */
export function parseNaira(value: unknown): number | null {
  if (typeof value === "number") return Number.isSafeInteger(value) ? value : null;
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[₦,\s]/g, "");
  if (!/^\d+$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isSafeInteger(n) ? n : null;
}

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export function validateProductInput(raw: RawProductInput): ValidationResult {
  const errors: string[] = [];

  const name = text(raw.name);
  if (name.length < 2) errors.push("Enter a product name.");
  else if (name.length > LIMITS.name) errors.push(`Product name must be ${LIMITS.name} characters or fewer.`);

  const slug = text(raw.slug) || slugify(name);
  if (!slug || !SLUG_PATTERN.test(slug) || slug.length > LIMITS.slug) {
    errors.push("The web address (slug) may only use lowercase letters, numbers and single hyphens.");
  }

  const category = text(raw.category);
  if (!categories.some((c) => c.slug === category)) errors.push("Choose a category.");

  const blurb = text(raw.blurb);
  if (blurb.length < 5) errors.push("Write a short description (at least 5 characters).");
  else if (blurb.length > LIMITS.blurb) errors.push(`The short description must be ${LIMITS.blurb} characters or fewer.`);

  // ---- details (bullet points)
  const rawDetails = Array.isArray(raw.details) ? raw.details : [];
  const details = rawDetails.map(text).filter(Boolean);
  if (details.length > LIMITS.details) errors.push(`Use at most ${LIMITS.details} detail lines.`);
  if (details.some((d) => d.length > LIMITS.detail)) {
    errors.push(`Each detail line must be ${LIMITS.detail} characters or fewer.`);
  }

  // ---- sizes
  const sizes: SizeOption[] = [];
  const rawSizes = Array.isArray(raw.sizes) ? raw.sizes : [];
  if (rawSizes.length > LIMITS.sizes) errors.push(`Use at most ${LIMITS.sizes} sizes.`);
  const seenSizes = new Set<string>();
  for (const entry of rawSizes) {
    const e = (entry && typeof entry === "object" ? entry : {}) as Record<string, unknown>;
    const label = text(e.label);
    const price = parseNaira(e.price);
    if (!label) {
      errors.push("Every size needs a name (for example “Queen (6 × 6 ft)”).");
      continue;
    }
    if (label.length > LIMITS.label) errors.push(`Size name “${label.slice(0, 20)}…” is too long.`);
    const key = label.toLowerCase();
    if (seenSizes.has(key)) errors.push(`The size “${label}” is listed twice.`);
    seenSizes.add(key);
    if (price === null || price <= 0 || price > LIMITS.maxPrice) {
      errors.push(`Enter a valid price in Naira for the size “${label}”.`);
      continue;
    }
    sizes.push({ label, price });
  }

  // ---- colours
  const colors: ColorOption[] = [];
  const rawColors = Array.isArray(raw.colors) ? raw.colors : [];
  if (rawColors.length > LIMITS.colors) errors.push(`Use at most ${LIMITS.colors} colours.`);
  const seenColors = new Set<string>();
  for (const entry of rawColors) {
    const e = (entry && typeof entry === "object" ? entry : {}) as Record<string, unknown>;
    const colorName = text(e.name);
    const hex = text(e.hex);
    if (!colorName) {
      errors.push("Every colour needs a name.");
      continue;
    }
    if (colorName.length > LIMITS.label) errors.push(`Colour name “${colorName.slice(0, 20)}…” is too long.`);
    const key = colorName.toLowerCase();
    if (seenColors.has(key)) errors.push(`The colour “${colorName}” is listed twice.`);
    seenColors.add(key);
    if (!HEX_PATTERN.test(hex)) {
      errors.push(`Pick a valid colour swatch for “${colorName}”.`);
      continue;
    }
    colors.push({ name: colorName, hex: hex.toLowerCase() });
  }

  // ---- price: with sizes the base price is simply the cheapest size
  let price: number | null;
  if (sizes.length > 0) {
    price = Math.min(...sizes.map((s) => s.price));
  } else {
    price = parseNaira(raw.price);
    if (price === null || price <= 0 || price > LIMITS.maxPrice) {
      errors.push("Enter a price in Naira (a whole number above zero), or add sizes with prices.");
    }
  }

  if (errors.length > 0 || price === null) return { ok: false, errors };

  return {
    ok: true,
    value: {
      slug,
      name,
      category,
      price,
      sizes,
      colors,
      blurb,
      details,
      featured: raw.featured === true,
    },
  };
}
