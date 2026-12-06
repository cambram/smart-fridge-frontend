import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import type { components } from "./types";

type Schemas = components["schemas"];
export type Location = Schemas["Location"];
export type Mode = Schemas["Mode"];
export type ScanOutcome = Omit<Schemas["ScanOutcome"], "result"> & {
  result: Schemas["ScanOutcome"]["result"] | "mode_changed" | "bad_card";
};
// The generated schema marks these optional (SQLModel defaults); the API always returns them.
export type Product = Schemas["Product"] & { id: number; times_scanned: number; last_scanned_at: string | null; in_stock: number };
export type ScanEvent = {
  id: number;
  barcode: string;
  mode: string;
  result: "added" | "removed" | "unknown" | "not_in_stock";
  item_id: number | null;
  at: string;
  undone_at: string | null;
  product_name: string | null;
};
export type InventoryItem = Schemas["InventoryItem"] & { id: number; scanned_in_at: string };
export type ProductPatch = Partial<
  Pick<
    Product,
    | "name" | "brand" | "kcal_100g" | "protein_100g" | "carbs_100g" | "fat_100g" | "pack_size_g"
    | "default_location" | "shelf_life_fridge_days" | "shelf_life_freezer_days" | "shelf_life_pantry_days"
  >
>;
export type Health = { status: string; db: string; mode: Mode; scanner?: "connected" | "disconnected" | "disabled" };

export const useProducts = () => useQuery({ queryKey: ["products"], queryFn: () => api<Product[]>("GET", "/products") });
export const useInventory = () =>
  useQuery({ queryKey: ["inventory"], queryFn: () => api<InventoryItem[]>("GET", "/inventory?status=in_stock") });
export const useScanEvents = () =>
  useQuery({ queryKey: ["scan-events"], queryFn: () => api<ScanEvent[]>("GET", "/scan-events?limit=20") });
export const useMode = () => useQuery({ queryKey: ["mode"], queryFn: () => api<{ mode: Mode }>("GET", "/mode") });
export const useHealth = () =>
  useQuery({ queryKey: ["health"], queryFn: () => api<Health>("GET", "/health"), refetchInterval: 15_000 });

// Each mutation refetches everything on success, so the acting device updates even when SSE is down.
function useAction<V, R>(fn: (v: V) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries() });
}

export const useSetMode = () => useAction((mode: Mode) => api<{ mode: Mode }>("PUT", "/mode", { mode }));
export const useScan = () => useAction((barcode: string) => api<ScanOutcome>("POST", "/scan", { barcode }));
export const useConsume = () => useAction((id: number) => api<InventoryItem>("POST", `/inventory/${id}/consume`));
export const useDiscard = () => useAction((id: number) => api<InventoryItem>("POST", `/inventory/${id}/discard`));
export const useUpdateItem = () =>
  useAction(({ id, ...patch }: { id: number; location?: Location; expires_at?: string }) =>
    api<InventoryItem>("PATCH", `/inventory/${id}`, patch));
export const useUpdateProduct = () =>
  useAction(({ id, ...patch }: { id: number } & ProductPatch) => api<Product>("PATCH", `/products/${id}`, patch));
export const useUndo = () => useAction(() => api<{ event_id: number; result: string; item_id: number }>("POST", "/scan/undo"));
export const useDeleteProduct = () => useAction((id: number) => api<null>("DELETE", `/products/${id}`));
export const useCreateProduct = () =>
  useAction((body: ProductPatch & { name: string; barcode?: string }) => api<Product>("POST", "/products", body));
export const useAddItems = () =>
  useAction((body: { product_id: number; location?: Location; qty: number }) =>
    api<InventoryItem[]>("POST", "/inventory", body));
