import type { Product } from "../api/queries";
import { downloadCsv, libraryCsv } from "../csv";
import { ago, cap, initials } from "../format";

type Props = { products: Product[]; all: Product[]; onEdit: (id: number) => void; onImport: () => void };

export default function Library({ products, all, onEdit, onImport }: Props) {
  const sorted = [...products].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <div className="section-h"><span>Library · {sorted.length}</span>
        <span><button className="btn sm" onClick={() => downloadCsv("library.csv", libraryCsv(all))}>Export CSV</button>{" "}
        <button className="btn sm" onClick={onImport}>Import CSV</button></span></div>
      <p className="hint">Every barcode you've scanned. Tap one to change its name, usual location or nutrition.</p>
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
            <span className="pill info" title="Usually kept in">{cap(p.default_location)}</span>
            <span className="kcal">
              {p.kcal_100g != null ? <>{p.kcal_100g} kcal<small>P {p.protein_100g ?? "–"} · C {p.carbs_100g ?? "–"} · F {p.fat_100g ?? "–"}</small></> : <small>No nutrition</small>}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
