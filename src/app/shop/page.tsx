import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ProductCard from "@/components/ProductCard";
import PickedForYou from "@/components/PickedForYou";
import { categories, getCategory } from "@/lib/products";
import { activeCountsByCategory, listProducts } from "@/lib/catalogue";

export const metadata: Metadata = { title: "Shop" };

// Products are managed from /b/admin, so this page must always show the live catalogue.
export const dynamic = "force-dynamic";

type SearchParams = Promise<{ category?: string; q?: string }>;

export default async function ShopPage({ searchParams }: { searchParams: SearchParams }) {
  const { category, q } = await searchParams;
  const active = category ? getCategory(category) : undefined;

  // An unknown category must not silently fall back to the full catalogue.
  if (category && !active) notFound();

  const query = (q ?? "").trim().slice(0, 80);
  const [list, counts] = await Promise.all([
    listProducts({ category: active?.slug, query }),
    activeCountsByCategory(),
  ]);
  // Only offer filters for groups that currently have something to buy.
  const liveCategories = categories.filter((c) => (counts[c.slug] ?? 0) > 0 || c.slug === active?.slug);
  const storeIsEmpty = Object.keys(counts).length === 0;

  return (
    <section className="section">
      <div className="section-head">
        <div>
          <h1 className="display">{active ? active.name : "The collection"}</h1>
          <p className="muted">{active ? active.tagline : "Everything for your bed, bath, windows and shelves."}</p>
        </div>
        <form action="/shop" className="search glass">
          {active && <input type="hidden" name="category" value={active.slug} />}
          <input type="search" name="q" defaultValue={q ?? ""} placeholder="Search products…" aria-label="Search products" maxLength={80} />
          <button type="submit" className="btn btn-primary">
            Search
          </button>
        </form>
      </div>

      {liveCategories.length > 0 && (
        <>
          <div className="chips filter-row desktop-category-filter" role="navigation" aria-label="Categories">
            <Link href="/shop" className={`chip ${!active ? "is-active" : ""}`}>
              All
            </Link>
            {liveCategories.map((c) => (
              <Link key={c.slug} href={`/shop?category=${c.slug}`} className={`chip ${active?.slug === c.slug ? "is-active" : ""}`}>
                {c.name}
              </Link>
            ))}
          </div>
          <details key={active?.slug ?? "all"} className="mobile-category-filter">
            <summary className="glass mobile-category-trigger">
              <span>Category</span>
              <span className="mobile-category-current">{active?.name ?? "All"}</span>
              <span className="mobile-category-chevron" aria-hidden="true">⌄</span>
            </summary>
            <div className="chips mobile-category-options" role="navigation" aria-label="Category options">
              <Link href="/shop" className={`chip ${!active ? "is-active" : ""}`}>
                All
              </Link>
              {liveCategories.map((c) => (
                <Link key={c.slug} href={`/shop?category=${c.slug}`} className={`chip ${active?.slug === c.slug ? "is-active" : ""}`}>
                  {c.name}
                </Link>
              ))}
            </div>
          </details>
        </>
      )}

      {/* Only on the full, unfiltered shop, so a search or category is never overridden. */}
      {!active && !query && list.length > 0 && <PickedForYou products={list} />}

      {list.length === 0 ? (
        storeIsEmpty ? (
          <div className="glass panel empty">
            <h2 className="display">Our collection is on its way</h2>
            <p className="muted">We&apos;re adding new pieces right now. Please check back soon.</p>
          </div>
        ) : (
          <div className="glass panel empty">
            <h2 className="display">Nothing matched</h2>
            <p className="muted">Try a different word, or browse all categories.</p>
            <Link href="/shop" className="btn btn-primary">
              Clear filters
            </Link>
          </div>
        )
      ) : (
        <div className="product-grid">
          {list.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      )}
    </section>
  );
}
