import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

const EVENTS = ["item_added", "item_removed", "item_updated", "product_pending", "product_updated", "mode_changed", "meal_updated"];

/** One EventSource for the app. Any event, and every (re)connect, refetches everything. */
export function useLiveEvents(): "live" | "offline" {
  const qc = useQueryClient();
  const [state, setState] = useState<"live" | "offline">("offline");
  useEffect(() => {
    const es = new EventSource("/api/events");
    const refetch = () => void qc.invalidateQueries();
    es.onopen = () => {
      setState("live");
      refetch(); // events were missed while offline
    };
    es.onerror = () => setState("offline"); // EventSource reconnects by itself
    es.onmessage = refetch;
    for (const name of EVENTS) es.addEventListener(name, refetch);
    return () => es.close();
  }, [qc]);
  return state;
}
