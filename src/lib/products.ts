// ---------------------------------------------------------------------------
// Catalogue types and pure helpers. Safe to import from client AND server code.
//
// Product data itself lives in the database and is managed from /b/admin.
// Product groups ("categories") are a fixed list below; products reference them
// by slug.
// ---------------------------------------------------------------------------

export type Pattern =
  | "pillow"
  | "sheet"
  | "quilt"
  | "fur"
  | "ribs"
  | "folds"
  | "towel"
  | "robe"
  | "flowers"
  | "books";

export type Category = {
  slug: string;
  name: string;
  tagline: string;
  tones: [string, string];
  pattern: Pattern;
};

export const categories: Category[] = [
  { slug: "bed-toppers", name: "Bed Toppers", tagline: "Cloud-soft comfort over any mattress", tones: ["#f4e9dc", "#d9c3a5"], pattern: "quilt" },
  { slug: "pillows", name: "Pillows", tagline: "Plump, supportive, made for sleep", tones: ["#efe3ea", "#c9a9bd"], pattern: "pillow" },
  { slug: "bedsheets", name: "Bedsheets", tagline: "Crisp, cool, effortlessly layered", tones: ["#dfe8e3", "#9db8aa"], pattern: "sheet" },
  { slug: "duvets", name: "Duvets", tagline: "Warm without the weight", tones: ["#f1e2d6", "#d29f84"], pattern: "quilt" },
  { slug: "fur-duvets", name: "Fur Duvets", tagline: "Plush, fluffy, deeply cosy", tones: ["#f3eee8", "#cbb9a6"], pattern: "fur" },
  { slug: "corduroy-duvets", name: "Corduroy Duvets", tagline: "Textured ribs, quiet luxury", tones: ["#e9d9c4", "#b98a5c"], pattern: "ribs" },
  { slug: "curtains", name: "Curtains", tagline: "Frame your windows, soften your light", tones: ["#e6dde9", "#a590b3"], pattern: "folds" },
  { slug: "towels", name: "Towels", tagline: "Thirsty, thick, spa-day ready", tones: ["#dbe9ea", "#8fb5ba"], pattern: "towel" },
  { slug: "bathing-robes", name: "Bathing Robes", tagline: "Wrap up after every shower", tones: ["#f0e0dc", "#c98e83"], pattern: "robe" },
  { slug: "decoration-flowers", name: "Decoration Flowers", tagline: "Blooms that never wilt", tones: ["#f3dfe3", "#d98f9f"], pattern: "flowers" },
  { slug: "decoration-novels", name: "Decoration Novels", tagline: "Shelf-styling books with character", tones: ["#e5e0d4", "#8f8566"], pattern: "books" },
];

export type SizeOption = { label: string; price: number };
export type ColorOption = { name: string; hex: string };

export type Product = {
  slug: string;
  name: string;
  category: string; // Category["slug"]
  /** Base ("from") price in Naira. Ignored per-size when `sizes` is set. */
  price: number;
  sizes?: SizeOption[];
  colors?: ColorOption[];
  blurb: string;
  details: string[];
  featured?: boolean;
  /** Public image URLs, primary image first. */
  images: string[];
};

export const getCategory = (slug: string) => categories.find((c) => c.slug === slug);

/** Lowest available price for "From ₦x" labels. */
export const fromPrice = (p: Pick<Product, "price" | "sizes">) =>
  p.sizes && p.sizes.length ? Math.min(...p.sizes.map((s) => s.price)) : p.price;

/**
 * Resolve a unit price from a product + chosen size.
 * Returns null if the selection is invalid, so the server can reject tampered carts.
 */
export function unitPriceFor(p: Pick<Product, "price" | "sizes">, size?: string | null): number | null {
  if (p.sizes && p.sizes.length > 0) {
    const match = p.sizes.find((s) => s.label === size);
    return match ? match.price : null;
  }

  // A product without size variants must not accept a forged/stale size value.
  return size == null ? p.price : null;
}

export function isValidColor(p: Pick<Product, "colors">, color?: string | null): boolean {
  if (!p.colors || p.colors.length === 0) return color == null;
  return !!p.colors.find((c) => c.name === color);
}
