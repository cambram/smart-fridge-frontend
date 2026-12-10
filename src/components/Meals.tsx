import { useState } from "react";
import type { Meal, Product } from "../api/queries";
import { copyText, shoppingText } from "../shopping";

type Props = {
  meals: Meal[];
  products: Product[];
  onEdit: (id: number | "new") => void;
  notify: (text: string, kind?: "ok" | "bad") => void;
};

export default function Meals({ meals, products, onEdit, notify }: Props) {
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const names = new Map(products.map((p) => [p.id, p.name]));
  const chosen = meals.filter((m) => picked.has(m.id));

  function toggle(id: number) {
    const next = new Set(picked);
    if (!next.delete(id)) next.add(id);
    setPicked(next);
  }

  async function copy() {
    const text = shoppingText(chosen, products);
    const n = text.split("\n").length - 1;
    if (await copyText(text)) notify(`Copied ${n} item${n === 1 ? "" : "s"} to the clipboard`);
    else notify("Couldn't copy the list", "bad");
  }

  return (
    <>
      <div className="section-h"><span>Meals · {meals.length}</span>
        <span><button className="btn sm" onClick={() => onEdit("new")}>＋ New meal</button>{" "}
        <button className="btn sm primary" disabled={chosen.length === 0} onClick={copy}>Copy shopping list{chosen.length > 0 && ` (${chosen.length})`}</button></span></div>
      <p className="hint">Tick one or more meals, then copy one combined shopping list to paste anywhere.</p>
      {meals.length === 0 && <div className="empty"><b>No meals</b>Build one from products in your library.</div>}
      <div className="list">
        {meals.map((m) => (
          <div key={m.id} className="row">
            <input type="checkbox" className="pick" id={`meal-${m.id}`} checked={picked.has(m.id)} onChange={() => toggle(m.id)} />
            <label className="name" htmlFor={`meal-${m.id}`}>
              <div>{m.name}</div>
              <small>{m.items.map((i) => `${names.get(i.product_id) ?? "Deleted product"}${i.qty > 1 ? ` ×${i.qty}` : ""}`).join(", ") || "No products yet"}</small>
            </label>
            <button className="btn sm" onClick={() => onEdit(m.id)}>Edit</button>
          </div>
        ))}
      </div>
    </>
  );
}
