import type { Location, Product } from "../api/queries";
import { daysLeft, freshness, freshnessLabel, stockFreshness, type ProductStock } from "../freshness";
import { cap, fmtDate, initials } from "../format";

const packKcal = (p: Product) =>
  p.kcal_100g != null && p.pack_size_g ? Math.round((p.kcal_100g * p.pack_size_g) / 100) : null;

export type SoonEntry = { product: Product; location: Location; scannedInAt: string; expiresAt: string };

type Props = {
  title: string;
  stock: ProductStock[];
  soon: SoonEntry[];
  searching: boolean;
  onOpen: (productId: number) => void;
};

export default function InventoryList({ title, stock, soon, searching, onOpen }: Props) {
  return (
    <>
      {soon.length > 0 && !searching && (
        <>
          <div className="section-h"><span>Use soon</span></div>
          <div className="soon">
            {soon.map((s) => {
              const d = daysLeft(s.expiresAt);
              return (
                <button key={`${s.product.id}-${s.scannedInAt}-${s.location}`} onClick={() => onOpen(s.product.id)}>
                  <b>{s.product.name}</b>
                  <span>{cap(s.location)} · in {fmtDate(s.scannedInAt)}</span>
                  <span className={`pill ${freshness(d)}`} style={{ justifySelf: "start" }}>{freshnessLabel(d)}</span>
                </button>
              );
            })}
          </div>
        </>
      )}
      <div className="section-h"><span>{title}</span><span>{stock.length} products</span></div>
      {stock.length === 0 ? (
        <div className="empty">
          <b>{searching ? "Nothing matches" : "Nothing here"}</b>
          {searching ? "Try a brand or clear the search." : "Scan an item to add it."}
        </div>
      ) : (
        <div className="list">
          {stock.map((s) => {
            const { product: p, items } = s;
            const kcal = packKcal(p);
            const days = daysLeft(s.soonest);
            return (
              <button key={p.id} className="row" onClick={() => onOpen(p.id)}>
                <span className={`tile ${items[0].location}`}>
                  {initials(p.name)}
                  {items.length > 1 && <i>{items.length}</i>}
                </span>
                <span className="name">
                  <div>
                    {p.name}
                    {p.status === "pending" && <span className="tag">Needs details</span>}
                  </div>
                  <small>{p.brand || cap(items[0].location)}{items.length > 1 ? ` · ${items.length} in stock` : ""}</small>
                </span>
                <span className={`pill ${stockFreshness(s)}`}>{freshnessLabel(days)}</span>
                <span className="kcal">
                  {kcal ? <>{kcal.toLocaleString("en-ZA")} kcal<small>per pack</small></> : <small>No nutrition</small>}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
