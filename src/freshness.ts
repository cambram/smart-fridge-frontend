import type { InventoryItem, Location, Product } from "./api/queries.ts";

export type Freshness = "ok" | "warn" | "bad" | "none" | "frozen"; // none = no expiry date entered
type Pill = { freshness: Freshness; label: string };
/** `first` is the item due soonest (null when all are frozen or undated); `due` is its time, Infinity when null. */
export type ProductStock = { product: Product; items: InventoryItem[]; first: InventoryItem | null; due: number; frozen: boolean };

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

/** Cooked leftovers keep 3 to 4 days in the fridge. */
const LEFTOVER_DAYS = 4;
export const isLeftover = (p: Product) => p.status === "leftover";

/** Calendar days since `since`: 0 on the same local day. */
export function daysOld(since: string, now = Date.now()): number {
  const day = (t: number) => {
    const d = new Date(t);
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  };
  return Math.round((day(now) - day(Date.parse(since))) / DAY);
}

export const ageFreshness = (days: number): Freshness => (days >= LEFTOVER_DAYS ? "bad" : days >= 2 ? "warn" : "ok");
export const ageLabel = (days: number) => (days === 0 ? "Made today" : `${days} day${days > 1 ? "s" : ""} old`);

/** When to eat an item by: the printed expiry, or LEFTOVER_DAYS after a leftover went in. Null when frozen or undated. */
export function dueAt(item: InventoryItem, product: Product): number | null {
  if (isFrozen(item)) return null;
  if (isLeftover(product)) return Date.parse(item.scanned_in_at) + LEFTOVER_DAYS * DAY;
  return item.expires_at ? Date.parse(item.expires_at) : null;
}

export function itemFreshness(item: InventoryItem, product: Product): Pill {
  if (isFrozen(item)) return { freshness: "frozen", label: "Frozen" };
  if (isLeftover(product)) {
    const d = daysOld(item.scanned_in_at);
    return { freshness: ageFreshness(d), label: ageLabel(d) };
  }
  const d = daysLeft(item.expires_at);
  return { freshness: freshness(d), label: freshnessLabel(d) };
}

/** One entry per product that has stock, optionally limited to one location, soonest due first. */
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
    let first: InventoryItem | null = null;
    let due = Infinity;
    for (const it of its) {
      const t = dueAt(it, product);
      if (t !== null && t < due) [first, due] = [it, t];
    }
    stock.push({ product, items: its, first, due, frozen: its.every(isFrozen) });
  }
  // Undated and frozen products sort last.
  return stock.sort((a, b) => a.due - b.due);
}

/** The pill for a product row: its soonest-due item. */
export function stockFreshness(s: ProductStock): Pill {
  if (s.first) return itemFreshness(s.first, s.product);
  return s.frozen ? { freshness: "frozen", label: "Frozen" } : { freshness: "none", label: freshnessLabel(null) };
}
