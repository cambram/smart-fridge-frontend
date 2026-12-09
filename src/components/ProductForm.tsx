import { useState, type FormEvent } from "react";
import {
  useDeleteProduct, useUpdateItem, useUpdateProduct,
  type InventoryItem, type Location, type Product, type ProductPatch, type Unit,
} from "../api/queries";
import { cap, dateToIso } from "../format";
import { useModal } from "./useModal";

const LOCATIONS: Location[] = ["fridge", "freezer", "pantry"];
const UNITS: Unit[] = ["g", "ml"];
// [field, label, input units per stored unit]. SA labels print energy in kJ; we store kcal (1 kcal = 4.2 kJ).
const NUTRITION = [
  ["kcal_100g", "Energy (kJ)", 4.2], ["protein_100g", "Protein (g)", 1], ["carbs_100g", "Carbs (g)", 1],
  ["fat_100g", "Fat (g)", 1], ["pack_size_g", "Pack size", 1],
] as const;
// Unit fields pass through untouched; converted ones round (kcal to 0.1, kJ to whole numbers).
const toStored = (v: number, unit: number) => (unit === 1 ? v : Math.round((v / unit) * 10) / 10);
const toInput = (v: number, unit: number) => (unit === 1 ? v : Math.round(v * unit));

type Props = { product: Product; items: InventoryItem[]; onClose: () => void };

export default function ProductForm({ product, items, onClose }: Props) {
  const ref = useModal();
  const [error, setError] = useState("");
  const [unit, setUnit] = useState<Unit>(product.unit ?? "g");
  const update = useUpdateProduct();
  const del = useDeleteProduct();
  const updateItem = useUpdateItem();
  // Packs scanned in without a date yet, e.g. the one that created this pending product.
  const undated = items.filter((i) => !i.expires_at);
  const pending = product.status === "pending";

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const str = (k: string) => String(f.get(k) ?? "").trim();
    const name = str("name");
    if (!name) return setError("Give the product a name so you can find it later.");
    const patch: ProductPatch = { name, brand: str("brand"), default_location: str("default_location") as Location, unit };
    for (const [k, , unit] of NUTRITION) patch[k] = str(k) === "" ? null : toStored(Math.max(0, Number(str(k))), unit);
    try {
      await update.mutateAsync({ id: product.id, ...patch });
      const expiry = str("expires_at");
      if (expiry) await Promise.all(undated.map((i) => updateItem.mutateAsync({ id: i.id, expires_at: dateToIso(expiry) })));
      onClose();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function remove() {
    if (!confirm(`Delete ${product.name || product.barcode}?`)) return;
    try {
      await del.mutateAsync(product.id);
      onClose();
    } catch (err) {
      setError((err as Error).message); // 409 detail: it still has inventory rows
    }
  }

  return (
    <dialog ref={ref} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="dlg-h">
          <h3>{pending ? "Add product details" : "Edit product"}</h3>
          <button type="button" className="iconbtn" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        <div className="dlg-b">
          {error && <p className="err" role="alert">{error}</p>}
          <label className="f">Name<input name="name" required defaultValue={pending ? "" : product.name} autoFocus /></label>
          <div className="grid2">
            <label className="f">Brand<input name="brand" defaultValue={product.brand ?? ""} /></label>
            <label className="f">Usually kept in
              <select name="default_location" defaultValue={product.default_location}>
                {LOCATIONS.map((l) => <option key={l} value={l}>{cap(l)}</option>)}
              </select>
            </label>
          </div>
          {undated.length > 0 && (
            <label className="f">Expiry date on the pack
              <input name="expires_at" type="date" />
              <small className="hint">
                Sets the date on {undated.length === 1 ? "the 1 item" : `the ${undated.length} items`} in stock without one.
              </small>
            </label>
          )}
          <fieldset>
            <legend>
              <span>Nutrition per 100 {unit} <span style={{ fontWeight: 400, color: "var(--mute)" }}>— optional</span></span>
              <span className="seg" role="radiogroup" aria-label="Measured in">
                {UNITS.map((u) => (
                  <label key={u}>
                    <input type="radio" name="unit" value={u} checked={unit === u} onChange={() => setUnit(u)} />{u}
                  </label>
                ))}
              </span>
            </legend>
            <div className="grid2">
              {NUTRITION.map(([k, label, unit]) => (
                <label className="f" key={k}>{k === "pack_size_g" ? `Pack size (${unit})` : label}
                  <input name={k} type="number" min="0" step="any" defaultValue={product[k] == null ? "" : toInput(product[k], unit)} />
                </label>
              ))}
            </div>
          </fieldset>
          <p className="hint" style={{ fontSize: 12 }}>#{product.id} · barcode {product.barcode} · {items.length} in stock</p>
        </div>
        <div className="dlg-f">
          <button type="button" className="btn danger" style={{ marginRight: "auto" }} onClick={remove} disabled={del.isPending}>Delete</button>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={update.isPending || updateItem.isPending}>Save</button>
        </div>
      </form>
    </dialog>
  );
}
