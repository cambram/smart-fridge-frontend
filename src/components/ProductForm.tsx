import { useState, type FormEvent } from "react";
import { useDeleteProduct, useUpdateProduct, type Location, type Product, type ProductPatch } from "../api/queries";
import { cap } from "../format";
import { useModal } from "./useModal";

const LOCATIONS: Location[] = ["fridge", "freezer", "pantry"];
const NUTRITION = [
  ["kcal_100g", "kcal"], ["protein_100g", "Protein (g)"], ["carbs_100g", "Carbs (g)"], ["fat_100g", "Fat (g)"], ["pack_size_g", "Pack size (g)"],
] as const;

type Props = { product: Product; inStock: number; onClose: () => void };

export default function ProductForm({ product, inStock, onClose }: Props) {
  const ref = useModal();
  const [error, setError] = useState("");
  const update = useUpdateProduct();
  const del = useDeleteProduct();
  const pending = product.status === "pending";

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const str = (k: string) => String(f.get(k) ?? "").trim();
    const name = str("name");
    if (!name) return setError("Give the product a name so you can find it later.");
    const patch: ProductPatch = { name, brand: str("brand"), default_location: str("default_location") as Location };
    for (const l of LOCATIONS) {
      const days = Number(str(`shelf_life_${l}_days`));
      if (!Number.isInteger(days) || days < 1) return setError(`${cap(l)} shelf life must be a whole number of days, at least 1.`);
      patch[`shelf_life_${l}_days`] = days;
    }
    for (const [k] of NUTRITION) patch[k] = str(k) === "" ? null : Math.max(0, Number(str(k)));
    try {
      await update.mutateAsync({ id: product.id, ...patch });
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
          <fieldset>
            <legend>Shelf life (days)</legend>
            <div className="grid3">
              {LOCATIONS.map((l) => (
                <label className="f" key={l}>{cap(l)}
                  <input name={`shelf_life_${l}_days`} type="number" min="1" defaultValue={product[`shelf_life_${l}_days`] ?? ""} />
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Nutrition per 100 g <span style={{ fontWeight: 400, color: "var(--mute)" }}>— optional</span></legend>
            <div className="grid2">
              {NUTRITION.map(([k, label]) => (
                <label className="f" key={k}>{label}
                  <input name={k} type="number" min="0" step="any" defaultValue={product[k] ?? ""} />
                </label>
              ))}
            </div>
          </fieldset>
          <p className="hint" style={{ fontSize: 12 }}>#{product.id} · barcode {product.barcode} · {inStock} in stock</p>
        </div>
        <div className="dlg-f">
          <button type="button" className="btn danger" style={{ marginRight: "auto" }} onClick={remove} disabled={del.isPending}>Delete</button>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={update.isPending}>Save</button>
        </div>
      </form>
    </dialog>
  );
}
