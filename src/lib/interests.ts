// "Picked for you": what a customer looked at, added to the cart or bought, remembered in
// THEIR OWN browser only (localStorage). Nothing here is sent to the server, holds personal
// details, or can change a price or an order: it only decides which products to show first.

export type InterestKind = "view" | "cart" | "buy";
export type InterestEvent = { slug: string; category: string; kind: InterestKind; at: number };

export const INTEREST_STORAGE_KEY = "bworld-interests";
export const MAX_EVENTS = 80;

const WEIGHT: Record<InterestKind, number> = { view: 1, cart: 3, buy: 6 };
const DAY = 24 * 60 * 60 * 1000;
/** Recent behaviour counts for more: an interest loses half its weight every two weeks. */
const HALF_LIFE = 14 * DAY;

const decay = (at: number, now: number) => 0.5 ** (Math.max(0, now - at) / HALF_LIFE);

export function isInterestEvent(value: unknown): value is InterestEvent {
  if (!value || typeof value !== "object") return false;
  const e = value as Record<string, unknown>;
  return (
    typeof e.slug === "string" && e.slug.length > 0 && e.slug.length <= 120 &&
    typeof e.category === "string" && e.category.length <= 60 &&
    (e.kind === "view" || e.kind === "cart" || e.kind === "buy") &&
    typeof e.at === "number" && Number.isFinite(e.at)
  );
}

/** Add an event, newest last, capped. Pure so it can be tested. */
export function appendEvent(events: InterestEvent[], event: InterestEvent): InterestEvent[] {
  return [...events, event].slice(-MAX_EVENTS);
}

export function loadEvents(): InterestEvent[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(INTEREST_STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isInterestEvent).slice(-MAX_EVENTS) : [];
  } catch {
    return [];
  }
}

export function recordInterest(slug: string, category: string, kind: InterestKind, now = Date.now()): void {
  try {
    const next = appendEvent(loadEvents(), { slug, category, kind, at: now });
    window.localStorage.setItem(INTEREST_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private browsing or full storage: personalisation just stays off.
  }
}

type Candidate = { slug: string; category: string };

/**
 * Rank products for a customer. Liked categories and the exact products they looked at score
 * highest; things they already bought are left out. Returns nothing until there is real signal.
 */
export function rankForYou<T extends Candidate>(products: readonly T[], events: readonly InterestEvent[], limit = 4, now = Date.now()): T[] {
  const byCategory = new Map<string, number>();
  const bySlug = new Map<string, number>();
  const bought = new Set<string>();
  for (const e of events) {
    const w = WEIGHT[e.kind] * decay(e.at, now);
    byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + w);
    bySlug.set(e.slug, (bySlug.get(e.slug) ?? 0) + w);
    if (e.kind === "buy") bought.add(e.slug);
  }
  return products
    .filter((p) => !bought.has(p.slug))
    .map((p) => ({ p, score: (byCategory.get(p.category) ?? 0) + 2 * (bySlug.get(p.slug) ?? 0) }))
    .filter((x) => x.score > 0.5)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.p);
}
