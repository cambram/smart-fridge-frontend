import type { InventoryItem, Product } from "./api/queries.ts";
import type { components } from "./api/types";
import { localDate } from "./format.ts";

// openapi-typescript marks defaulted fields required; the API defaults unit to g, and an upsert without it keeps the current unit.
type ProductCreate = Omit<components["schemas"]["ProductCreate"], "unit"> & Partial<Pick<components["schemas"]["ProductCreate"], "unit">>;

export const CSV_COLUMNS = [
  "barcode", "name", "brand", "location", "kcal_100g", "protein_100g", "carbs_100g", "fat_100g", "pack_size_g",
] as const;
const NUMBERS = ["kcal_100g", "protein_100g", "carbs_100g", "fat_100g", "pack_size_g"] as const;
const LOCATIONS = ["fridge", "freezer", "pantry"] as const;

export const CSV_TEMPLATE =
  `${CSV_COLUMNS.join(",")}\r\n6001234567890,"Milk, full cream 2L",Clover,fridge,64,3.3,4.8,3.4,2000\r\n`;

export type CsvRow = { line: number; body: ProductCreate & { barcode: string } } | { line: number; skip: string };

/** RFC 4180 cells: quoted cells may hold commas, quotes ("") and newlines. Each record keeps its start line. */
function records(text: string): { line: number; cells: string[] }[] {
  const out: { line: number; cells: string[] }[] = [];
  let cells: string[] = [], cell = "", quoted = false, line = 1, start = 1;
  const endRecord = () => { cells.push(cell); out.push({ line: start, cells }); cells = []; cell = ""; start = line; };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "\n") line++;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { cells.push(cell); cell = ""; }
    else if (ch === "\n") endRecord();
    else if (ch !== "\r") cell += ch;
  }
  endRecord();
  return out.map((r) => ({ ...r, cells: r.cells.map((c) => c.trim()) })).filter((r) => r.cells.some(Boolean));
}

/** Parse the library CSV into products to create. Columns may come in any order; barcode and name are required. */
export function parseProductCsv(text: string): { rows: CsvRow[] } | { error: string } {
  const recs = records(text.replace(/^﻿/, ""));
  const header = recs.shift()?.cells.map((c) => c.toLowerCase()) ?? [];
  const unknown = header.filter((h) => !(CSV_COLUMNS as readonly string[]).includes(h));
  if (!header.includes("barcode") || !header.includes("name") || unknown.length) {
    return { error: `First line must be the header: ${CSV_COLUMNS.join(",")}` };
  }
  const rows = recs.map(({ line, cells }): CsvRow => {
    const get = (col: string) => cells[header.indexOf(col)] ?? "";
    const barcode = get("barcode");
    if (!barcode) return { line, skip: "no barcode" };
    if (/e\+/i.test(barcode)) return { line, skip: `barcode ${barcode} was turned into a number by a spreadsheet; format that column as text` };
    if (!get("name")) return { line, skip: "no name" };
    const body: ProductCreate & { barcode: string } = { barcode, name: get("name") };
    if (get("brand")) body.brand = get("brand");
    const loc = get("location").toLowerCase();
    if (loc) {
      if (!(LOCATIONS as readonly string[]).includes(loc)) return { line, skip: `location must be ${LOCATIONS.join(", ")}` };
      body.default_location = loc as (typeof LOCATIONS)[number];
    }
    for (const col of NUMBERS) {
      const v = get(col);
      if (v === "") continue;
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0) return { line, skip: `${col} not a number` };
      body[col] = n;
    }
    return { line, body };
  });
  return { rows };
}

type Cell = string | number | null | undefined;

/** RFC 4180 text: cells with commas, quotes or newlines are quoted. */
export const toCsv = (rows: Cell[][]) =>
  rows.map((r) => r.map((c) => { const v = String(c ?? ""); return /[",\r\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v; }).join(",")).join("\r\n") + "\r\n";

/** The whole library in the import format, so an edited export re-imports as an update. */
export const libraryCsv = (products: Product[]) =>
  toCsv([[...CSV_COLUMNS], ...products.map((p) => CSV_COLUMNS.map((c) => (c === "location" ? p.default_location : p[c])))]);

/** One row per pack in stock. */
export function inventoryCsv(items: InventoryItem[], products: Product[]) {
  const byId = new Map(products.map((p) => [p.id, p]));
  return toCsv([
    ["barcode", "name", "brand", "location", "scanned_in", "expires", "frozen_since"],
    ...items.map((i) => {
      const p = byId.get(i.product_id);
      return [p?.barcode, p?.name, p?.brand, i.location, localDate(i.scanned_in_at), i.expires_at && localDate(i.expires_at), i.frozen_at && localDate(i.frozen_at)];
    }),
  ]);
}

export function downloadCsv(filename: string, text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
