import "server-only";
import type { Prisma } from "@prisma/client";
import { getDb } from "./db";
import type { ColorOption, Product, SizeOption } from "./products";

// Server-side catalogue reads. Only ACTIVE products are ever visible to shoppers
// or accepted at checkout; the admin area uses the *Admin* helpers instead.

const imageInclude = {
  // Never pull image bytes into product lists: only ids, in display order.
  images: { select: { id: true }, orderBy: [{ position: "asc" }, { createdAt: "asc" }] },
} satisfies Prisma.ProductInclude;

type Row = Prisma.ProductGetPayload<{ include: typeof imageInclude }>;

export const imageUrl = (id: string) => `/api/images/${id}`;

function parseSizes(value: Prisma.JsonValue | null): SizeOption[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const out: SizeOption[] = [];
  for (const v of value) {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const { label, price } = v as Record<string, unknown>;
      if (typeof label === "string" && typeof price === "number" && Number.isSafeInteger(price)) {
        out.push({ label, price });
      }
    }
  }
  return out.length ? out : undefined;
}

function parseColors(value: Prisma.JsonValue | null): ColorOption[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const out: ColorOption[] = [];
  for (const v of value) {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const { name, hex } = v as Record<string, unknown>;
      if (typeof name === "string" && typeof hex === "string") out.push({ name, hex });
    }
  }
  return out.length ? out : undefined;
}

function parseDetails(value: Prisma.JsonValue): string[] {
  return Array.isArray(value) ? value.filter((d): d is string => typeof d === "string") : [];
}

export function toProduct(row: Row): Product {
  return {
    slug: row.slug,
    name: row.name,
    category: row.categorySlug,
    price: row.price,
    sizes: parseSizes(row.sizes),
    colors: parseColors(row.colors),
    blurb: row.blurb,
    details: parseDetails(row.details),
    featured: row.featured,
    images: row.images.map((i) => imageUrl(i.id)),
  };
}

export async function listProducts(opts: { category?: string; query?: string } = {}): Promise<Product[]> {
  const prisma = getDb();
  const q = opts.query?.trim();
  const rows = await prisma.product.findMany({
    where: {
      status: "ACTIVE",
      ...(opts.category ? { categorySlug: opts.category } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { blurb: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: imageInclude,
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
  });
  return rows.map(toProduct);
}

export async function listFeatured(limit = 8): Promise<Product[]> {
  const prisma = getDb();
  const rows = await prisma.product.findMany({
    where: { status: "ACTIVE", featured: true },
    include: imageInclude,
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return rows.map(toProduct);
}

export async function getActiveProduct(slug: string): Promise<Product | null> {
  const prisma = getDb();
  const row = await prisma.product.findFirst({ where: { slug, status: "ACTIVE" }, include: imageInclude });
  return row ? toProduct(row) : null;
}

/** Active products for the given slugs, keyed by slug (cart + checkout validation). */
export async function getActiveProductsBySlug(slugs: string[]): Promise<Map<string, Product>> {
  const prisma = getDb();
  const unique = [...new Set(slugs)];
  if (unique.length === 0) return new Map();
  const rows = await prisma.product.findMany({
    where: { slug: { in: unique }, status: "ACTIVE" },
    include: imageInclude,
  });
  return new Map(rows.map((r) => [r.slug, toProduct(r)]));
}

export async function relatedProducts(category: string, excludeSlug: string, limit = 3): Promise<Product[]> {
  const prisma = getDb();
  const rows = await prisma.product.findMany({
    where: { status: "ACTIVE", categorySlug: category, slug: { not: excludeSlug } },
    include: imageInclude,
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return rows.map(toProduct);
}

/** Active product count per category slug, for the home page tiles. */
export async function activeCountsByCategory(): Promise<Record<string, number>> {
  const prisma = getDb();
  const groups = await prisma.product.groupBy({
    by: ["categorySlug"],
    where: { status: "ACTIVE" },
    _count: { _all: true },
  });
  return Object.fromEntries(groups.map((g) => [g.categorySlug, g._count._all]));
}

/** True when any order (paid or not) contains this product: such products can only be archived. */
export async function productHasOrders(slug: string): Promise<boolean> {
  const prisma = getDb();
  const count = await prisma.order.count({
    where: { items: { array_contains: [{ slug }] } },
  });
  return count > 0;
}
