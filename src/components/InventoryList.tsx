import type { InventoryItem, Product } from "../api/queries";
import { isLeftover, itemFreshness, stockFreshness, type ProductStock } from "../freshness";
import { cap, fmtDate, initials } from "../format";

const packKcal = (p: Product) =>
  p.kcal_100g != null && p.pack_size_g ? Math.round((p.kcal_100g * p.pack_size_g) / 100) : null;

export type SoonEntry = { product: Product; item: InventoryItem };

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
            {soon.map(({ product, item }) => {
              const f = itemFreshness(item, product);
              return (
                <button key={item.id} onClick={() => onOpen(product.id)}>
                  <b>{product.name}</b>
                  <span>{cap(item.location)} · in {fmtDate(item.scanned_in_at)}</span>
                  <span className={`pill ${f.freshness}`} style={{ justifySelf: "start" }}>{f.label}</span>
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
          {searching ? "Try a brand or clear the search." : "Scan an item or add leftovers."}
        </div>
      ) : (
        <div className="list">
          {stock.map((s) => {
            const { product: p, items } = s;
            const kcal = packKcal(p);
            const f = stockFreshness(s);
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
                    {isLeftover(p) && <span className="tag">Leftover</span>}
                  </div>
                  <small>{p.brand || cap(items[0].location)}{items.length > 1 ? ` · ${items.length} in stock` : ""}</small>
                </span>
                <span className={`pill ${f.freshness}`}>{f.label}</span>
                <span className="kcal">
                  {kcal ? <>{kcal.toLocaleString("en-ZA")} kcal<small>per pack</small></> : !isLeftover(p) && <small>No nutrition</small>}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
