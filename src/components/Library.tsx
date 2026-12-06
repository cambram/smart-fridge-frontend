import type { Product } from "../api/queries";
import { ago, initials } from "../format";

type Props = { products: Product[]; onEdit: (id: number) => void; onImport: () => void };

export default function Library({ products, onEdit, onImport }: Props) {
  const sorted = [...products].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <div className="section-h"><span>Library · {sorted.length}</span>
        <button className="btn sm" onClick={onImport}>Import nutrition CSV</button></div>
      <p className="hint">Every barcode you've scanned. Tap one to change its name, usual location, shelf life or nutrition.</p>
      {sorted.length === 0 && <div className="empty"><b>No products</b>Nothing matches.</div>}
      <div className="list">
        {sorted.map((p) => (
          <button key={p.id} className="row" onClick={() => onEdit(p.id)}>
            <span className={`tile ${p.default_location}`}>{initials(p.name || "?")}</span>
            <span className="name">
              <div>{p.name || p.barcode}{p.status === "pending" && <span className="tag">Needs details</span>}</div>
              <small>
                #{p.id} · {p.barcode} · scanned {p.times_scanned}×{p.last_scanned_at && `, last ${ago(p.last_scanned_at)}`} · {p.in_stock} in stock
              </small>
            </span>
            <span className="pill info" title="Shelf life: fridge / freezer / pantry">
              {p.shelf_life_fridge_days ?? "–"}d · {p.shelf_life_freezer_days ?? "–"}d · {p.shelf_life_pantry_days ?? "–"}d
            </span>
            <span className="kcal">
              {p.kcal_100g != null ? <>{p.kcal_100g} kcal<small>P {p.protein_100g ?? "–"} · C {p.carbs_100g ?? "–"} · F {p.fat_100g ?? "–"}</small></> : <small>No nutrition</small>}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
