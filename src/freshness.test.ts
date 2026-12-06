import assert from "node:assert/strict";
import { test } from "node:test";
import type { InventoryItem, Product } from "./api/queries.ts";
import { daysLeft, freshness, freshnessLabel, groupStock, stockFreshness, stockLabel } from "./freshness.ts";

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
  assert.equal(frozen.soonest, null);
  assert.equal(stockFreshness(frozen), "frozen");
  assert.equal(stockLabel(frozen), "Frozen");
  const [mixed] = groupStock([product], [item(1, "freezer", "2019-01-01T00:00:00Z"), item(2, "fridge", expired)]);
  assert.equal(mixed.soonest?.toISOString(), "2020-01-01T00:00:00.000Z");
  assert.equal(stockFreshness(mixed), "bad");
});
