import type { InventoryItem, Location, Product } from "./api/queries.ts";

export type Freshness = "ok" | "warn" | "bad" | "none" | "frozen"; // none = no expiry date entered
export type ProductStock = { product: Product; items: InventoryItem[]; soonest: Date | null; frozen: boolean };

/** Below -18 °C food keeps indefinitely, so a frozen item's printed expiry no longer applies. */
export const isFrozen = (i: InventoryItem) => i.location === "freezer";

const DAY = 864e5;

/** Whole days until expiry, rounded up. Negative once expired. Null when undated. */
export function daysLeft(expiresAt: string | Date | null | undefined, now = Date.now()): number | null {
  if (!expiresAt) return null;
  return Math.ceil((new Date(expiresAt).getTime() - now) / DAY);
}

/** Thresholds from docs/mockup.html fresh(): expired or today = bad, up to 3 days = warn. */
export function freshness(days: number | null): Freshness {
  if (days === null) return "none";
  if (days <= 0) return "bad";
  if (days <= 3) return "warn";
  return "ok";
}

export function freshnessLabel(days: number | null): string {
  if (days === null) return "No expiry date";
  if (days < 0) return `Expired ${-days}d ago`;
  if (days === 0) return "Use today";
  if (days <= 3) return `${days} day${days > 1 ? "s" : ""} left`;
  if (days > 60) return `${Math.round(days / 30)} months`;
  return `${days} days left`;
}

/** One entry per product that has stock, optionally limited to one location, soonest expiry first. */
export function groupStock(products: Product[], items: InventoryItem[], location?: Location): ProductStock[] {
  const byProduct = new Map<number, InventoryItem[]>();
  for (const it of items) {
    if (location && it.location !== location) continue;
    byProduct.set(it.product_id, [...(byProduct.get(it.product_id) ?? []), it]);
  }
  const stock: ProductStock[] = [];
  for (const product of products) {
    const its = byProduct.get(product.id);
    if (!its) continue;
    const times = its.flatMap((i) => (i.expires_at && !isFrozen(i) ? [new Date(i.expires_at).getTime()] : []));
    stock.push({ product, items: its, soonest: times.length ? new Date(Math.min(...times)) : null, frozen: its.every(isFrozen) });
  }
  // Undated and frozen products sort last.
  return stock.sort((a, b) => (a.soonest?.getTime() ?? Infinity) - (b.soonest?.getTime() ?? Infinity));
}

export const stockFreshness = (s: ProductStock): Freshness => (s.frozen ? "frozen" : freshness(daysLeft(s.soonest)));
export const stockLabel = (s: ProductStock) => (s.frozen ? "Frozen" : freshnessLabel(daysLeft(s.soonest)));
