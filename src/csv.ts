export const CSV_COLUMNS = ["id", "kcal_100g", "protein_100g", "carbs_100g", "fat_100g", "pack_size_g"] as const;
type Field = Exclude<(typeof CSV_COLUMNS)[number], "id">;

export type CsvRow =
  | { line: number; id: number; patch: Partial<Record<Field, number>> }
  | { line: number; skip: string };

/** Parse the nutrition CSV. Empty cell = keep current value. `ids` = products that exist. */
export function parseNutritionCsv(text: string, ids: ReadonlySet<number>): { rows: CsvRow[] } | { error: string } {
  const lines = text.split(/\r?\n/).map((l, i) => ({ line: i + 1, cells: l.split(",").map((c) => c.trim()) })).filter((l) => l.cells.some(Boolean));
  const header = lines.shift()?.cells.map((c) => c.toLowerCase().replace(/^\uFEFF/, "")).join(",");
  if (header !== CSV_COLUMNS.join(",")) return { error: `First line must be the header: ${CSV_COLUMNS.join(",")}` };
  const rows = lines.map(({ line, cells }): CsvRow => {
    const id = Number(cells[0]);
    if (cells[0] === "" || !Number.isInteger(id) || !ids.has(id)) return { line, skip: `id ${cells[0] || "(empty)"} not found` };
    const patch: Partial<Record<Field, number>> = {};
    for (const [k, name] of CSV_COLUMNS.slice(1).entries()) {
      const v = cells[k + 1] ?? "";
      if (v === "") continue;
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0) return { line, skip: `${name} not a number` };
      patch[name as Field] = n;
    }
    return Object.keys(patch).length ? { line, id, patch } : { line, skip: "no values to update" };
  });
  return { rows };
}
