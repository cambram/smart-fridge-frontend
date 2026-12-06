import { useState, type FormEvent } from "react";
import { useMode, useScan, type ScanOutcome } from "../api/queries";
import { cap } from "../format";

const RESULT: Record<ScanOutcome["result"], string> = {
  added: "Added",
  removed: "Removed",
  unknown: "Added · needs details",
  not_in_stock: "Not in stock",
};

export default function ScanPanel() {
  const mode = useMode().data?.mode ?? "add";
  const scan = useScan();
  const [code, setCode] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    const barcode = code.trim();
    if (!barcode) return;
    scan.mutate(barcode);
    setCode("");
  }

  return (
    <aside className="side" aria-label="Scanner">
      <div className="side-h">
        <h2>Scanning</h2>
        <span className={`pill ${mode === "remove" ? "bad" : "info"}`}>{cap(mode)} mode</span>
      </div>
      <form className="scanform" onSubmit={submit}>
        <label className="sr" htmlFor="code">Barcode</label>
        <input id="code" inputMode="numeric" placeholder="Type or scan a barcode" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} />
        <button className="btn dark" disabled={scan.isPending}>Scan</button>
      </form>
      <p className="scanres" aria-live="polite">
        {scan.isError && <span className="res not_in_stock">{scan.error.message}</span>}
        {scan.data && (
          <>
            <span className={`res ${scan.data.result}`}>{RESULT[scan.data.result]}</span> · {scan.data.barcode}
          </>
        )}
      </p>
    </aside>
  );
}
