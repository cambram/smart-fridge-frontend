import { useCallback, useState } from "react";
import { useInventory, useMeals, useProducts, type Location } from "./api/queries";
import Header from "./components/Header";
import ItemSheet from "./components/ItemSheet";
import ScanPanel from "./components/ScanPanel";
import AddItemDialog from "./components/AddItemDialog";
import LeftoverDialog from "./components/LeftoverDialog";
import CsvImportDialog from "./components/CsvImportDialog";
import Library from "./components/Library";
import Meals from "./components/Meals";
import MealDialog from "./components/MealDialog";
import PendingQueue from "./components/PendingQueue";
import ProductForm from "./components/ProductForm";
import InventoryList, { type SoonEntry } from "./components/InventoryList";
import Toast, { type ToastMsg } from "./components/Toast";
import { downloadCsv, inventoryCsv } from "./csv";
import { cap } from "./format";
import { dueAt, groupStock, isLeftover, itemFreshness } from "./freshness";
import { useLiveEvents } from "./useLiveEvents";

type Tab = "inventory" | "scan" | "library" | "meals" | "pending";
const FIND: Partial<Record<Tab, string>> = { library: "Find a product…", meals: "Find a meal…" };
const FILTERS: (Location | "all")[] = ["all", "fridge", "freezer", "pantry"];

export default function App() {
  const live = useLiveEvents();
  const products = useProducts().data ?? [];
  const items = useInventory().data ?? [];
  const meals = useMeals().data ?? [];
  const [location, setLocation] = useState<Location | "all">("all");
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Tab>("inventory");
  const [openId, setOpenId] = useState<number | null>(null);
  const [importing, setImporting] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addingLeftover, setAddingLeftover] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [mealId, setMealId] = useState<number | "new" | null>(null);

  const [toast, setToast] = useState<ToastMsg | null>(null);
  const notify = (text: string, kind: "ok" | "bad" = "ok") => setToast({ text, kind, n: Date.now() });
  const clearToast = useCallback(() => setToast(null), []);

  const q = query.trim().toLowerCase();
  const stock = groupStock(products, items, location === "all" ? undefined : location).filter(
    (s) => !q || `${s.product.name} ${s.product.brand ?? ""}`.toLowerCase().includes(q),
  );
  const byId = new Map(products.map((p) => [p.id, p]));
  const soon: SoonEntry[] = items
    .flatMap((i) => {
      const product = byId.get(i.product_id);
      const f = product && itemFreshness(i, product).freshness;
      return product && (f === "warn" || f === "bad") ? [{ product, item: i }] : [];
    })
    .sort((a, b) => dueAt(a.item, a.product)! - dueAt(b.item, b.product)!)
    .slice(0, 8);

  const pending = products.filter((p) => p.status === "pending");
  const library = products.filter((p) => !isLeftover(p));
  const sheetProduct = openId === null ? undefined : byId.get(openId);
  const editProduct = editId === null ? undefined : byId.get(editId);

  return (
    <div className="app" data-tab={tab}>
      <section className="main" aria-label="Inventory">
        <Header live={live} />
        {tab !== "pending" && (
          <div className="searchrow">
            <label className="search">
              <span className="sr">Search</span>
              <input placeholder={FIND[tab] ?? "Find an item…"} autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
          </div>
        )}
        {tab === "inventory" || tab === "scan" ? (
          <>
            <nav className="chips" aria-label="Location">
              {FILTERS.map((l) => (
                <button key={l} className="chip" aria-pressed={l === location} onClick={() => setLocation(l)}>
                  {cap(l)}<small>{l === "all" ? items.length : items.filter((i) => i.location === l).length}</small>
                </button>
              ))}
              <button className="btn sm primary fab" style={{ marginLeft: "auto" }} onClick={() => setAddingLeftover(true)}>＋ Leftovers</button>
              <button className="btn sm csv" onClick={() => downloadCsv("inventory.csv", inventoryCsv(items, products))}>Export CSV</button>
            </nav>
            <div className="scroll">
              <InventoryList title={cap(location)} stock={stock} soon={soon} searching={!!q} onOpen={setOpenId} />
            </div>
          </>
        ) : tab === "library" ? (
          <div className="scroll"><Library products={library.filter((p) => !q || `${p.name} ${p.brand ?? ""}`.toLowerCase().includes(q))} all={library} onEdit={setEditId} onImport={() => setImporting(true)} /></div>
        ) : tab === "meals" ? (
          <div className="scroll"><Meals meals={meals.filter((m) => !q || m.name.toLowerCase().includes(q))} products={products} onEdit={setMealId} notify={notify} /></div>
        ) : (
          <div className="scroll"><PendingQueue pending={pending} items={items} onEdit={setEditId} /></div>
        )}
        <nav className="bottom" aria-label="Sections">
          <button className="tab" aria-current={tab === "inventory" ? "page" : undefined} onClick={() => setTab("inventory")}>Inventory</button>
          <button className="tab tab-scan" aria-current={tab === "scan" ? "page" : undefined} onClick={() => setTab("scan")}>Scan</button>
          <button className="tab" aria-current={tab === "library" ? "page" : undefined} onClick={() => setTab("library")}>Library</button>
          <button className="tab" aria-current={tab === "meals" ? "page" : undefined} onClick={() => setTab("meals")}>Meals</button>
          <button className="tab" aria-current={tab === "pending" ? "page" : undefined} onClick={() => setTab("pending")}>
            Needs details {pending.length > 0 && <span className="badge">{pending.length}</span>}
          </button>
        </nav>
      </section>
      <ScanPanel onAdd={() => setAdding(true)} notify={notify} />
      {sheetProduct && (
        <ItemSheet
          product={sheetProduct}
          items={items.filter((i) => i.product_id === sheetProduct.id)}
          onClose={() => setOpenId(null)}
          onEdit={() => { setEditId(sheetProduct.id); setOpenId(null); }}
        />
      )}
      {editProduct && (
        <ProductForm
          key={editProduct.id}
          product={editProduct}
          items={items.filter((i) => i.product_id === editProduct.id)}
          onClose={() => setEditId(null)}
        />
      )}
      {adding && <AddItemDialog products={products} onClose={() => setAdding(false)} onAdded={notify} />}
      {addingLeftover && <LeftoverDialog onClose={() => setAddingLeftover(false)} onAdded={notify} />}
      {mealId !== null && (
        <MealDialog
          key={mealId}
          meal={meals.find((m) => m.id === mealId)}
          products={library}
          onClose={() => setMealId(null)}
          notify={notify}
        />
      )}
      {importing && <CsvImportDialog notify={notify} onClose={() => setImporting(false)} />}
      <Toast msg={toast} onDone={clearToast} />
    </div>
  );
}
