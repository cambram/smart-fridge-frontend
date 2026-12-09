import assert from "node:assert/strict";
import { test } from "node:test";
import type { InventoryItem, Product } from "./api/queries.ts";
import { ageFreshness, ageLabel, daysLeft, daysOld, freshness, freshnessLabel, groupStock, stockFreshness } from "./freshness.ts";

test("freshness boundaries match the mockup", () => {
  const f = (d: number | null) => freshness(d);
  assert.deepEqual([-1, 0, 1, 3, 4].map(f), ["bad", "bad", "warn", "warn", "ok"]);
  assert.equal(f(null), "none");
});

test("daysLeft rounds up and handles undated", () => {
  const now = Date.parse("2026-12-06T12:00:00Z");
  assert.equal(daysLeft("2026-12-06T13:00:00Z", now), 1);
  assert.equal(daysLeft("2026-12-06T12:00:00Z", now), 0);
  assert.equal(daysLeft("2026-12-05T11:00:00Z", now), -1);
  assert.equal(daysLeft(null, now), null);
});

test("labels", () => {
  assert.equal(freshnessLabel(-2), "Expired 2d ago");
  assert.equal(freshnessLabel(0), "Use today");
  assert.equal(freshnessLabel(1), "1 day left");
  assert.equal(freshnessLabel(300), "10 months");
});

test("frozen items ignore their printed expiry", () => {
  const product = { id: 1, name: "Peas" } as Product;
  const item = (id: number, location: InventoryItem["location"], expires_at: string) =>
    ({ id, product_id: 1, location, expires_at, scanned_in_at: "2026-12-01T00:00:00Z" }) as InventoryItem;
  const expired = "2020-01-01T00:00:00Z";
  const [frozen] = groupStock([product], [item(1, "freezer", expired)]);
  assert.equal(frozen.first, null);
  assert.deepEqual(stockFreshness(frozen), { freshness: "frozen", label: "Frozen" });
  const [mixed] = groupStock([product], [item(1, "freezer", "2019-01-01T00:00:00Z"), item(2, "fridge", expired)]);
  assert.equal(mixed.first?.id, 2);
  assert.equal(stockFreshness(mixed).freshness, "bad");
});

test("leftovers age by calendar days and sort with dated food", () => {
  const now = new Date(2026, 11, 9, 8, 0).getTime();
  assert.equal(daysOld(new Date(2026, 11, 9, 0, 5).toISOString(), now), 0);
  assert.equal(daysOld(new Date(2026, 11, 8, 23, 50).toISOString(), now), 1);
  assert.deepEqual([0, 1, 2, 3, 4, 9].map(ageFreshness), ["ok", "ok", "warn", "warn", "bad", "bad"]);
  assert.deepEqual([0, 1, 5].map(ageLabel), ["Made today", "1 day old", "5 days old"]);

  const soup = { id: 1, name: "Soup", status: "leftover" } as Product;
  const milk = { id: 2, name: "Milk", status: "complete" } as Product;
  const items = [
    { id: 1, product_id: 1, location: "fridge", scanned_in_at: new Date(Date.now() - 864e5).toISOString() },
    { id: 2, product_id: 2, location: "fridge", expires_at: new Date(Date.now() + 10 * 864e5).toISOString(), scanned_in_at: "2026-12-01T00:00:00Z" },
  ] as InventoryItem[];
  const stock = groupStock([milk, soup], items);
  assert.deepEqual(stock.map((s) => s.product.name), ["Soup", "Milk"]);
  assert.deepEqual(stockFreshness(stock[0]), { freshness: "ok", label: "1 day old" });
});
