import assert from "node:assert/strict";
import { test } from "node:test";
import { parseNutritionCsv } from "./csv.ts";

const H = "id,kcal_100g,protein_100g,carbs_100g,fat_100g,pack_size_g";
const ids = new Set([1, 2, 3]);

test("updates, skips unknown id and bad number, keeps empty cells out of the patch", () => {
  const r = parseNutritionCsv(`${H}\r\n1,135,8.5,9,7,\n2,250,4,30,12,300\n99,1,1,1,1,\n3,abc,1,1,1,1\n`, ids);
  assert.deepEqual("rows" in r && r.rows, [
    { line: 2, id: 1, patch: { kcal_100g: 135, protein_100g: 8.5, carbs_100g: 9, fat_100g: 7 } },
    { line: 3, id: 2, patch: { kcal_100g: 250, protein_100g: 4, carbs_100g: 30, fat_100g: 12, pack_size_g: 300 } },
    { line: 4, skip: "id 99 not found" },
    { line: 5, skip: "kcal_100g not a number" },
  ]);
});

test("header is required", () => {
  assert.ok("error" in parseNutritionCsv("1,2,3,4,5,6", ids));
  assert.ok("error" in parseNutritionCsv("", ids));
});

test("negative, empty-row and short-row cases", () => {
  const r = parseNutritionCsv(`${H}\n1,-5\n2,,,,,\n3,10`, ids);
  assert.deepEqual("rows" in r && r.rows, [
    { line: 2, skip: "kcal_100g not a number" },
    { line: 3, skip: "no values to update" },
    { line: 4, id: 3, patch: { kcal_100g: 10 } },
  ]);
});
