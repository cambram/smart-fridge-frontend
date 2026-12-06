import { useState, type FormEvent } from "react";
import { useMode, useScan, useScanEvents, useUndo, type ScanEvent, type ScanOutcome } from "../api/queries";
import { ago, cap, initials } from "../format";

const RESULT: Record<ScanOutcome["result"], string> = {
  added: "Added",
  removed: "Removed",
  unknown: "Added · needs details",
  not_in_stock: "Not in stock",
  mode_changed: "Mode changed",
  bad_card: "Unknown mode card",
};
const UNDOABLE = ["added", "unknown", "removed"];

type Props = { onAdd: () => void; notify: (text: string, kind?: "ok" | "bad") => void };

export default function ScanPanel({ onAdd, notify }: Props) {
  const mode = useMode().data?.mode ?? "add";
  const scan = useScan();
  const undo = useUndo();
  const events = useScanEvents().data ?? [];
  const [code, setCode] = useState("");
  const undoable = events.find((e) => !e.undone_at && UNDOABLE.includes(e.result));

  function submit(e: FormEvent) {
    e.preventDefault();
    const barcode = code.trim();
    if (!barcode) return;
    scan.mutate(barcode);
    setCode("");
  }
  const doUndo = () =>
    undo.mutate(undefined, {
      onSuccess: (r) => notify(`Undid: ${r.result === "removed" ? "remove" : "add"}`),
      onError: (e) => notify(e.message, "bad"),
    });

  const row = (e: ScanEvent) => {
    const name = e.product_name ?? e.barcode;
    const done = !!e.undone_at;
    return (
      <div className={`logrow ${done ? "undone" : ""}`} key={e.id}>
        <span className="tile none">{initials(name)}</span>
        <span className="name">
          <div>{name}</div>
          <small><span className={`res ${e.result}`}>{done ? "Undone" : RESULT[e.result]}</span> · {ago(e.at)}</small>
        </span>
        {e === undoable ? <button className="btn sm" onClick={doUndo} disabled={undo.isPending}>Undo</button> : <span />}
      </div>
    );
  };

  return (
    <aside className="side" aria-label="Scanner">
      <div className="side-h">
        <h2>Scanning</h2>
        <span className={`pill ${mode === "remove" ? "bad" : "info"}`}>{cap(mode)} mode</span>
      </div>
      <form className="scanform" onSubmit={submit}>
        <label className="sr" htmlFor="code">Barcode</label>
        <input id="code" placeholder="Type or scan a barcode" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} />
        <button className="btn dark" disabled={scan.isPending}>Scan</button>
      </form>
      <p className="scanres" aria-live="polite">
        {scan.isError && <span className="res not_in_stock">{scan.error.message}</span>}
        {scan.data && (
          <>
            <span className={`res ${scan.data.result}`}>{RESULT[scan.data.result]}</span>
            {" · "}{scan.data.result === "mode_changed" ? `${cap(scan.data.mode)} mode` : scan.data.barcode}
          </>
        )}
      </p>
      <div className="section-h" style={{ margin: "0 20px" }}>
        <span>Recent scans</span><span>{events.length ? `last ${events.length}` : ""}</span>
      </div>
      <div className="log">
        {events.length ? events.map(row) : <div className="empty"><b>No scans yet</b>Scan something to see it here.</div>}
      </div>
      <div className="side-f">
        <div className="actions">
          <button className="btn" disabled={!undoable || undo.isPending} onClick={doUndo}>Undo last scan</button>
          <button className="btn primary" onClick={onAdd}>Add item</button>
        </div>
      </div>
    </aside>
  );
}
