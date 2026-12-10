import { useState, type FormEvent } from "react";
import { useDeleteMeal, useSaveMeal, type Meal, type MealItem, type Product } from "../api/queries";
import { initials } from "../format";
import { useModal } from "./useModal";

type Props = { meal?: Meal; products: Product[]; onClose: () => void; notify: (msg: string) => void };

export default function MealDialog({ meal, products, onClose, notify }: Props) {
  const ref = useModal();
  const save = useSaveMeal();
  const del = useDeleteMeal();
  const [name, setName] = useState(meal?.name ?? "");
  const [items, setItems] = useState<MealItem[]>(meal?.items ?? []);
  const [filter, setFilter] = useState("");
  const [error, setError] = useState("");

  const byId = new Map(products.map((p) => [p.id, p]));
  const f = filter.trim().toLowerCase();
  const inMeal = new Set(items.map((i) => i.product_id));
  const choices = products
    .filter((p) => !inMeal.has(p.id) && (!f || `${p.name} ${p.brand ?? ""}`.toLowerCase().includes(f)))
    .sort((a, b) => a.name.localeCompare(b.name));
  const setQty = (id: number, qty: number) => setItems(items.map((i) => (i.product_id === id ? { ...i, qty } : i)));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const meal_name = name.trim();
    if (!meal_name) return setError('Name the meal, e.g. "Tacos".');
    try {
      await save.mutateAsync({ id: meal?.id, name: meal_name, items: items.map((i) => ({ ...i, qty: Math.min(99, Math.max(1, Math.round(i.qty) || 1)) })) });
      notify(`Saved ${meal_name}`);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function remove() {
    if (!meal || !confirm(`Delete ${meal.name}?`)) return;
    await del.mutateAsync(meal.id);
    notify(`Deleted ${meal.name}`);
    onClose();
  }

  return (
    <dialog ref={ref} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="dlg-h">
          <h3>{meal ? "Edit meal" : "New meal"}</h3>
          <button type="button" className="iconbtn" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        <div className="dlg-b">
          {error && <p className="err" role="alert">{error}</p>}
          <label className="f">Meal
            <input placeholder="e.g. Tacos" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <div className="section-h"><span>In this meal · {items.length}</span></div>
          {items.length === 0 && <p className="hint">Add products from your library below.</p>}
          <div className="list">
            {items.map((i) => {
              const p = byId.get(i.product_id);
              return (
                <div key={i.product_id} className="row meal-item">
                  <span className={`tile ${p?.default_location ?? "none"}`}>{initials(p?.name || "?")}</span>
                  <span className="name"><div>{p?.name ?? "Deleted product"}</div>{p?.brand && <small>{p.brand}</small>}</span>
                  <input type="number" min="1" max="99" aria-label={`How many ${p?.name ?? ""}`} value={i.qty}
                    onChange={(e) => setQty(i.product_id, Number(e.target.value))} />
                  <button type="button" className="iconbtn" aria-label={`Remove ${p?.name ?? "product"}`}
                    onClick={() => setItems(items.filter((x) => x.product_id !== i.product_id))}>✕</button>
                </div>
              );
            })}
          </div>
          <label className="f" style={{ marginTop: 14 }}>Add from library
            <input placeholder="Type to filter…" autoComplete="off" value={filter} onChange={(e) => setFilter(e.target.value)} />
          </label>
          <div className="list picker">
            {choices.map((p) => (
              <button type="button" key={p.id} className="row" onClick={() => setItems([...items, { product_id: p.id, qty: 1 }])}>
                <span className={`tile ${p.default_location}`}>{initials(p.name || "?")}</span>
                <span className="name"><div>{p.name || p.barcode}</div>{p.brand && <small>{p.brand}</small>}</span>
                <span className="pill info">＋ Add</span>
              </button>
            ))}
            {choices.length === 0 && <p className="hint" style={{ padding: 12, margin: 0 }}>No more products match.</p>}
          </div>
        </div>
        <div className="dlg-f">
          {meal && <button type="button" className="btn danger" style={{ marginRight: "auto" }} disabled={del.isPending} onClick={remove}>Delete</button>}
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={save.isPending}>Save</button>
        </div>
      </form>
    </dialog>
  );
}
