import { useState } from "react";
import {
  useConsume, useDiscard, useUpdateItem,
  type InventoryItem, type Location, type Product,
} from "../api/queries";
import { cap, dateToIso, fmtDate, localDate } from "../format";
import { isFrozen, isLeftover, itemFreshness } from "../freshness";
import { useModal } from "./useModal";

const LOCATIONS: Location[] = ["fridge", "freezer", "pantry"];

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
  // Frozen items last: their expiry no longer counts.
  const key = (i: InventoryItem) => (isFrozen(i) ? Infinity : Date.parse(i.expires_at ?? "9999"));
  const leftover = isLeftover(product);
  const sorted = [...items].sort((a, b) => key(a) - key(b));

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
          const f = itemFreshness(it, product);
          const frozen = isFrozen(it);
          return (
            <div className="unit" key={it.id}>
              <div className="meta">
                <span>#{k + 1} · {cap(it.location)} · {leftover ? "made" : "scanned"} {fmtDate(it.scanned_in_at)}</span>
                {frozen
                  ? <span className="pill frozen">Frozen{it.frozen_at ? ` ${fmtDate(it.frozen_at)}` : ""}</span>
                  : <span className={`pill ${f.freshness}`}>{f.label}</span>}
              </div>
              <div className="ctrls">
                <label>
                  <span className="sr">Location</span>
                  <select value={it.location} onChange={(e) => run(update.mutateAsync({ id: it.id, location: e.target.value as Location }))}>
                    {LOCATIONS.map((l) => <option key={l} value={l}>{cap(l)}</option>)}
                  </select>
                </label>
                {leftover && (
                  <label>
                    <span className="sr">Date made</span>
                    <input
                      type="date"
                      key={it.scanned_in_at}
                      max={localDate(new Date().toISOString())}
                      defaultValue={localDate(it.scanned_in_at)}
                      onChange={(e) => e.target.value && run(update.mutateAsync({ id: it.id, scanned_in_at: dateToIso(e.target.value) }))}
                    />
                  </label>
                )}
                {!leftover && <label className={frozen ? "na" : undefined} title={frozen ? "Expiry doesn't apply while frozen" : undefined}>
                  <span className="sr">Expiry date{frozen ? " (doesn't apply while frozen)" : ""}</span>
                  <input
                    type="date"
                    key={it.expires_at}
                    defaultValue={it.expires_at ? localDate(it.expires_at) : ""}
                    onChange={(e) => e.target.value && run(update.mutateAsync({ id: it.id, expires_at: dateToIso(e.target.value) }))}
                  />
                </label>}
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
        {!leftover && <button className="btn" onClick={onEdit}>Edit product</button>}
        <button className="btn dark" onClick={onClose}>Done</button>
      </div>
    </dialog>
  );
}
