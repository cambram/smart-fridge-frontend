import assert from "node:assert/strict";
import { test } from "node:test";
import { CSV_TEMPLATE, parseProductCsv } from "./csv.ts";

test("template parses to one complete product", () => {
  assert.deepEqual(parseProductCsv(CSV_TEMPLATE), {
    rows: [{
      line: 2,
      body: {
        barcode: "6001234567890", name: "Milk, full cream 2L", brand: "Clover", default_location: "fridge",
        kcal_100g: 64, protein_100g: 3.3, carbs_100g: 4.8, fat_100g: 3.4, pack_size_g: 2000,
      },
    }],
  });
});

test("any column order, optional cells left out, quotes and BOM handled", () => {
  const r = parseProductCsv('﻿Name,Barcode,Location\r\n"Say ""cheese""",111,Freezer\n\nBread,222,\n');
  assert.deepEqual(r, {
    rows: [
      { line: 2, body: { barcode: "111", name: 'Say "cheese"', default_location: "freezer" } },
      { line: 4, body: { barcode: "222", name: "Bread" } },
    ],
  });
});

test("bad rows are skipped with a reason, good rows kept", () => {
  const r = parseProductCsv("barcode,name,location,kcal_100g\n,Salt,,\n6.00123E+12,Milk,,\n3,,,\n4,Ice,garage,\n5,Jam,,abc\n6,Oats,pantry,370\n");
  assert.deepEqual("rows" in r && r.rows.map((x) => ("skip" in x ? x.skip.split(" ")[0] : x.body.barcode)), [
    "no", "barcode", "no", "location", "kcal_100g", "6",
  ]);
});

test("header must name barcode and name, and only known columns", () => {
  assert.ok("error" in parseProductCsv(""));
  assert.ok("error" in parseProductCsv("barcode,brand\n1,x"));
  assert.ok("error" in parseProductCsv("barcode,name,expiry\n1,x,2027-01-01"));
});
