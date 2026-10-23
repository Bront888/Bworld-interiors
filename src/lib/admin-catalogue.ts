import "server-only";
import type { Prisma, ProductStatus } from "@prisma/client";
import { getDb } from "./db";
import { imageUrl, toProduct } from "./catalogue";
import type { Product } from "./products";

// Admin-side reads: unlike the storefront helpers these include ARCHIVED products.

const include = {
  images: { select: { id: true }, orderBy: [{ position: "asc" }, { createdAt: "asc" }] },
} satisfies Prisma.ProductInclude;

export type AdminProduct = Product & {
  id: string;
  status: ProductStatus;
  archivedAt: Date | null;
  updatedAt: Date;
  imageIds: string[];
};

type Row = Prisma.ProductGetPayload<{ include: typeof include }>;

function toAdminProduct(row: Row): AdminProduct {
  return {
    ...toProduct(row),
    id: row.id,
    status: row.status,
    archivedAt: row.archivedAt,
    updatedAt: row.updatedAt,
    imageIds: row.images.map((i) => i.id),
  };
}

export async function listAdminProducts(status?: ProductStatus): Promise<AdminProduct[]> {
  const prisma = getDb();
  const rows = await prisma.product.findMany({
    where: status ? { status } : undefined,
    include,
    orderBy: [{ updatedAt: "desc" }],
  });
  return rows.map(toAdminProduct);
}

export async function getAdminProduct(id: string): Promise<AdminProduct | null> {
  const prisma = getDb();
  const row = await prisma.product.findUnique({ where: { id }, include });
  return row ? toAdminProduct(row) : null;
}

export async function adminStats() {
  const prisma = getDb();
  const [active, archived, paid, pending] = await Promise.all([
    prisma.product.count({ where: { status: "ACTIVE" } }),
    prisma.product.count({ where: { status: "ARCHIVED" } }),
    prisma.order.count({ where: { status: "PAID" } }),
    prisma.order.count({ where: { status: "PENDING" } }),
  ]);
  return { active, archived, paid, pending };
}

export { imageUrl };
