import type { InventoryItem, Product } from "../api/queries";

type Props = { pending: Product[]; items: InventoryItem[]; onEdit: (productId: number) => void };

export default function PendingQueue({ pending, items, onEdit }: Props) {
  if (pending.length === 0) {
    return (
      <div className="empty">
        <b>All products have details</b>
        When you scan a barcode we don't recognise, it shows up here. The item still goes into stock.
      </div>
    );
  }
  return (
    <>
      <div className="section-h"><span>Needs details</span><span>{pending.length}</span></div>
      <p className="hint">Add details once and every later scan is automatic.</p>
      <div className="list">
        {pending.map((p) => (
          <button key={p.id} className="row" onClick={() => onEdit(p.id)}>
            <span className={`tile ${p.default_location}`}>?</span>
            <span className="name">
              <div>{p.barcode}</div>
              <small>#{p.id} · {items.filter((i) => i.product_id === p.id).length} in stock</small>
            </span>
            <span className="pill warn">Add details</span>
            <span className="kcal" />
          </button>
        ))}
      </div>
    </>
  );
}
