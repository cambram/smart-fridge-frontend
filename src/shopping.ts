import type { Meal, Product } from "./api/queries";

/** Plain-text list for the chosen meals: one line per product, quantities summed across meals. */
export function shoppingText(meals: Meal[], products: Product[]): string {
  const byId = new Map(products.map((p) => [p.id, p]));
  const qty = new Map<number, number>();
  for (const m of meals) {
    for (const i of m.items) {
      if (byId.has(i.product_id)) qty.set(i.product_id, (qty.get(i.product_id) ?? 0) + i.qty);
    }
  }
  const lines = [...qty].map(([id, n]) => {
    const p = byId.get(id)!;
    return `- ${p.name}${p.brand ? ` (${p.brand})` : ""}${n > 1 ? ` ×${n}` : ""}${p.in_stock ? ` (have ${p.in_stock})` : ""}`;
  });
  return [`Shopping list: ${meals.map((m) => m.name).join(", ")}`, ...lines.sort((a, b) => a.localeCompare(b))].join("\n");
}

/** Copy from a tap. http://fridge.local is not a secure context, so phones have no navigator.clipboard there. */
export function copyText(text: string): Promise<boolean> {
  if (window.isSecureContext && navigator.clipboard) return navigator.clipboard.writeText(text).then(() => true, () => false);
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px"; // 16px stops iOS zooming in
  document.body.append(ta);
  ta.focus();
  ta.setSelectionRange(0, text.length); // iOS ignores select()
  const ok = document.execCommand("copy");
  ta.remove();
  return Promise.resolve(ok);
}
