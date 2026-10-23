import { PrismaClient } from "@prisma/client";
import { products } from "./catalogue-seed.ts";

const prisma = new PrismaClient();

try {
  const existing = await prisma.product.count();
  if (existing > 0) {
    console.log("Catalogue seed skipped because product records already exist.");
  } else {
    const result = await prisma.product.createMany({
      data: products.map((product) => ({
        slug: product.slug,
        name: product.name,
        categorySlug: product.category,
        price: product.price,
        sizes: product.sizes,
        colors: product.colors,
        blurb: product.blurb,
        details: product.details,
        featured: product.featured ?? false,
      })),
      skipDuplicates: true,
    });
    console.log("Seeded " + result.count + " existing catalogue entries. Product photos can be uploaded in the admin dashboard.");
  }
} finally {
  await prisma.$disconnect();
}