import { useState, type FormEvent } from "react";
import { useAddItems, useCreateProduct, type Location, type Product } from "../api/queries";
import { cap, dateToIso, localDate } from "../format";
import { useModal } from "./useModal";

const LOCATIONS: Location[] = ["fridge", "freezer", "pantry"];
const LEFTOVER = "leftover";
const inDays = (n: number) => localDate(new Date(Date.now() + n * 864e5).toISOString());

type Props = { products: Product[]; onClose: () => void; onAdded: (msg: string) => void };

export default function AddItemDialog({ products, onClose, onAdded }: Props) {
  const ref = useModal();
  const create = useCreateProduct();
  const add = useAddItems();
  const [filter, setFilter] = useState("");
  const [pid, setPid] = useState(LEFTOVER);
  const [dish, setDish] = useState("");
  const [loc, setLoc] = useState<"" | Location>("");
  const [qty, setQty] = useState("1");
  const [expiry, setExpiry] = useState(inDays(3)); // leftovers keep about 3 days
  const [error, setError] = useState("");

  const f = filter.trim().toLowerCase();
  const shown = products
    .filter((p) => p.status === "complete" && (!f || `${p.name} ${p.brand ?? ""}`.toLowerCase().includes(f)))
    .sort((a, b) => a.name.localeCompare(b.name));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const n = Number(qty);
    if (!Number.isInteger(n) || n < 1 || n > 20) return setError("Quantity must be a whole number from 1 to 20.");
    const leftover = pid === LEFTOVER;
    if (leftover && !dish.trim()) return setError('Name the dish, e.g. "Butter chicken".');
    if (!leftover && !pid) return setError("Pick a product.");
    try {
      // ponytail: a failed second call leaves an item-less leftover product; delete it in the Library.
      const product = leftover
        ? await create.mutateAsync({ name: `Leftover: ${dish.trim()}`, default_location: "fridge" })
        : products.find((p) => p.id === Number(pid))!;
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
            <select size={6} value={pid} onChange={(e) => { setPid(e.target.value); setExpiry(e.target.value === LEFTOVER ? inDays(3) : ""); }} aria-label="Product">
              <option value={LEFTOVER}>＋ Leftover…</option>
              {shown.map((p) => <option key={p.id} value={p.id}>{p.name}{p.brand ? ` · ${p.brand}` : ""}</option>)}
            </select>
          </label>
          {pid === LEFTOVER && (
            <label className="f">Dish name
              <input placeholder="e.g. Butter chicken" value={dish} onChange={(e) => setDish(e.target.value)} autoFocus />
            </label>
          )}
          <div className="grid2">
            <label className="f">Location
              <select value={loc} onChange={(e) => setLoc(e.target.value as "" | Location)}>
                <option value="">{pid === LEFTOVER ? "Fridge" : "Product default"}</option>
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
          <button className="btn primary" disabled={create.isPending || add.isPending}>Add</button>
        </div>
      </form>
    </dialog>
  );
}
