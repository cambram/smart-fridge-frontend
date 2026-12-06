import { useState } from "react";
import {
  useConsume, useDiscard, useUpdateItem,
  type InventoryItem, type Location, type Product,
} from "../api/queries";
import { cap, fmtDate } from "../format";
import { daysLeft, freshness, freshnessLabel } from "../freshness";
import { useModal } from "./useModal";

const LOCATIONS: Location[] = ["fridge", "freezer", "pantry"];
const localDate = (iso: string) => {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

type Props = { product: Product; items: InventoryItem[]; onClose: () => void; onEdit: () => void };

export default function ItemSheet({ product, items, onClose, onEdit }: Props) {
  const ref = useModal();
  const [error, setError] = useState("");
  const consume = useConsume();
  const discard = useDiscard();
  const update = useUpdateItem();
  const run = (p: Promise<unknown>) => {
    setError("");
    p.catch((e: Error) => setError(e.message));
  };
  const sorted = [...items].sort((a, b) => Date.parse(a.expires_at ?? "9999") - Date.parse(b.expires_at ?? "9999"));

  return (
    <dialog ref={ref} onClose={onClose}>
      <div className="dlg-h">
        <h3>{product.name}</h3>
        <button className="iconbtn" aria-label="Close" onClick={onClose}>✕</button>
      </div>
      <div className="dlg-b">
        {error && <p className="err" role="alert">{error}</p>}
        {sorted.length === 0 && <div className="empty"><b>None left</b>Everything of this product has been used.</div>}
        {sorted.map((it, k) => {
          const days = daysLeft(it.expires_at);
          return (
            <div className="unit" key={it.id}>
              <div className="meta">
                <span>#{k + 1} · {cap(it.location)} · scanned {fmtDate(it.scanned_in_at)}</span>
                <span className={`pill ${freshness(days)}`}>{freshnessLabel(days)}</span>
              </div>
              <div className="ctrls">
                <label>
                  <span className="sr">Location</span>
                  <select value={it.location} onChange={(e) => run(update.mutateAsync({ id: it.id, location: e.target.value as Location }))}>
                    {LOCATIONS.map((l) => <option key={l} value={l}>{cap(l)}</option>)}
                  </select>
                </label>
                <label>
                  <span className="sr">Expiry date</span>
                  <input
                    type="date"
                    key={it.expires_at}
                    defaultValue={it.expires_at ? localDate(it.expires_at) : ""}
                    onChange={(e) => e.target.value && run(update.mutateAsync({ id: it.id, expires_at: new Date(`${e.target.value}T12:00`).toISOString() }))}
                  />
                </label>
              </div>
              <div className="btns">
                <button className="btn sm primary" onClick={() => run(consume.mutateAsync(it.id))}>Used it</button>
                <button className="btn sm danger" onClick={() => run(discard.mutateAsync(it.id))}>Threw it out</button>
              </div>
            </div>
          );
        })}
      </div>
      <div className="dlg-f">
        <button className="btn" onClick={onEdit}>Edit product</button>
        <button className="btn dark" onClick={onClose}>Done</button>
      </div>
    </dialog>
  );
}
