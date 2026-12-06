import assert from "node:assert/strict";
import { test } from "node:test";
import { daysLeft, freshness, freshnessLabel } from "./freshness.ts";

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
