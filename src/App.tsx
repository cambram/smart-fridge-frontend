import { useState } from "react";
import { useInventory, useProducts, type Location } from "./api/queries";
import Header from "./components/Header";
import ItemSheet from "./components/ItemSheet";
import InventoryList, { type SoonEntry } from "./components/InventoryList";
import { cap } from "./format";
import { daysLeft, freshness, groupStock } from "./freshness";
import { useLiveEvents } from "./useLiveEvents";

const LOCATIONS: Location[] = ["fridge", "freezer", "pantry"];

export default function App() {
  const live = useLiveEvents();
  const products = useProducts().data ?? [];
  const items = useInventory().data ?? [];
  const [location, setLocation] = useState<Location>("fridge");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);

  const q = query.trim().toLowerCase();
  const stock = groupStock(products, items, location).filter(
    (s) => !q || `${s.product.name} ${s.product.brand ?? ""}`.toLowerCase().includes(q),
  );
  const byId = new Map(products.map((p) => [p.id, p]));
  const soon: SoonEntry[] = items
    .flatMap((i) => {
      const product = byId.get(i.product_id);
      const f = freshness(daysLeft(i.expires_at));
      return product && i.expires_at && (f === "warn" || f === "bad")
        ? [{ product, location: i.location, scannedInAt: i.scanned_in_at, expiresAt: i.expires_at }]
        : [];
    })
    .sort((a, b) => Date.parse(a.expiresAt) - Date.parse(b.expiresAt))
    .slice(0, 8);

  const sheetProduct = openId === null ? undefined : byId.get(openId);

  return (
    <div className="app">
      <section className="main" aria-label="Inventory">
        <Header live={live} />
        <div className="searchrow">
          <label className="search">
            <span className="sr">Search</span>
            <input placeholder="Find an item…" autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
        </div>
        <nav className="chips" aria-label="Location">
          {LOCATIONS.map((l) => (
            <button key={l} className="chip" aria-pressed={l === location} onClick={() => setLocation(l)}>
              {cap(l)}<small>{items.filter((i) => i.location === l).length}</small>
            </button>
          ))}
        </nav>
        <div className="scroll">
          <InventoryList title={cap(location)} stock={stock} soon={soon} searching={!!q} onOpen={setOpenId} />
        </div>
      </section>
      <aside className="side" aria-label="Scanner">
        <div className="side-h"><h2>Scanning</h2></div>
      </aside>
      {sheetProduct && (
        <ItemSheet
          product={sheetProduct}
          items={items.filter((i) => i.product_id === sheetProduct.id)}
          onClose={() => setOpenId(null)}
          onEdit={() => setOpenId(null)}
        />
      )}
    </div>
  );
}
