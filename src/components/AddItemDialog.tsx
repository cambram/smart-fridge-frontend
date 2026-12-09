import { useState, type FormEvent } from "react";
import { useAddItems, type Location, type Product } from "../api/queries";
import { cap, dateToIso } from "../format";
import { useModal } from "./useModal";

const LOCATIONS: Location[] = ["fridge", "freezer", "pantry"];

type Props = { products: Product[]; onClose: () => void; onAdded: (msg: string) => void };

export default function AddItemDialog({ products, onClose, onAdded }: Props) {
  const ref = useModal();
  const add = useAddItems();
  const [filter, setFilter] = useState("");
  const [pid, setPid] = useState("");
  const [loc, setLoc] = useState<"" | Location>("");
  const [qty, setQty] = useState("1");
  const [expiry, setExpiry] = useState("");
  const [error, setError] = useState("");

  const f = filter.trim().toLowerCase();
  const shown = products
    .filter((p) => p.status === "complete" && (!f || `${p.name} ${p.brand ?? ""}`.toLowerCase().includes(f)))
    .sort((a, b) => a.name.localeCompare(b.name));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const n = Number(qty);
    if (!Number.isInteger(n) || n < 1 || n > 20) return setError("Quantity must be a whole number from 1 to 20.");
    if (!pid) return setError("Pick a product.");
    try {
      const product = products.find((p) => p.id === Number(pid))!;
      const items = await add.mutateAsync({
        product_id: product.id, location: loc || undefined, qty: n, expires_at: expiry ? dateToIso(expiry) : undefined,
      });
      onAdded(`Added ${n} × ${product.name} to ${items[0]?.location ?? (loc || product.default_location)}`);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <dialog ref={ref} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="dlg-h">
          <h3>Add item</h3>
          <button type="button" className="iconbtn" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        <div className="dlg-b">
          {error && <p className="err" role="alert">{error}</p>}
          <label className="f">Find product
            <input placeholder="Type to filter…" autoComplete="off" value={filter} onChange={(e) => setFilter(e.target.value)} />
          </label>
          <label className="f">Product
            <select size={6} value={pid} onChange={(e) => setPid(e.target.value)} aria-label="Product">
              {shown.map((p) => <option key={p.id} value={p.id}>{p.name}{p.brand ? ` · ${p.brand}` : ""}</option>)}
            </select>
          </label>
          <div className="grid2">
            <label className="f">Location
              <select value={loc} onChange={(e) => setLoc(e.target.value as "" | Location)}>
                <option value="">Product default</option>
                {LOCATIONS.map((l) => <option key={l} value={l}>{cap(l)}</option>)}
              </select>
            </label>
            <label className="f">Quantity
              <input type="number" min="1" max="20" value={qty} onChange={(e) => setQty(e.target.value)} />
            </label>
          </div>
          <label className="f">Expiry date on the pack <span style={{ fontWeight: 400, color: "var(--mute)" }}>— optional</span>
            <input type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} />
          </label>
        </div>
        <div className="dlg-f">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={add.isPending}>Add</button>
        </div>
      </form>
    </dialog>
  );
}
