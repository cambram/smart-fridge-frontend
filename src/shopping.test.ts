import assert from "node:assert/strict";
import { test } from "node:test";
import type { Meal, Product } from "./api/queries";
import { shoppingText } from "./shopping.ts";

const p = (id: number, name: string, extra: Partial<Product> = {}) => ({ id, name, in_stock: 0, ...extra }) as Product;

test("sums quantities across meals, notes stock, skips deleted products", () => {
  const products = [p(1, "Mince", { brand: "Woolies" }), p(2, "Wraps", { in_stock: 1 }), p(3, "Cheese")];
  const meals: Meal[] = [
    { id: 1, name: "Tacos", items: [{ product_id: 1, qty: 2 }, { product_id: 2, qty: 1 }, { product_id: 9, qty: 1 }] },
    { id: 2, name: "Burritos", items: [{ product_id: 2, qty: 1 }, { product_id: 3, qty: 1 }] },
  ];
  assert.equal(
    shoppingText(meals, products),
    "Shopping list: Tacos, Burritos\n- Cheese\n- Mince (Woolies) ×2\n- Wraps ×2 (have 1)",
  );
});
