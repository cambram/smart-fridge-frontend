import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { api } from "../api/client";
import type { Product } from "../api/queries";
import { CSV_COLUMNS, parseNutritionCsv } from "../csv";
import { useModal } from "./useModal";

type Line = { line: number; ok: boolean; text: string };

export default function CsvImportDialog({ products, onClose }: { products: Product[]; onClose: () => void }) {
  const ref = useModal();
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [report, setReport] = useState<Line[] | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setReport(null);
    const parsed = parseNutritionCsv(text, new Set(products.map((p) => p.id)));
    if ("error" in parsed) return setError(parsed.error);
    setBusy(true);
    const names = new Map(products.map((p) => [p.id, p.name]));
    const out: Line[] = [];
    for (const r of parsed.rows) {
      if ("skip" in r) { out.push({ line: r.line, ok: false, text: `skipped: ${r.skip}` }); continue; }
      try {
        await api("PATCH", `/products/${r.id}`, r.patch);
        out.push({ line: r.line, ok: true, text: `updated #${r.id} ${names.get(r.id) ?? ""}` });
      } catch (err) {
        out.push({ line: r.line, ok: false, text: `skipped: ${(err as Error).message}` });
      }
    }
    setReport(out);
    setBusy(false);
    void qc.invalidateQueries();
  }

  const done = report?.filter((l) => l.ok).length ?? 0;
  return (
    <dialog ref={ref} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="dlg-h">
          <h3>Import nutrition (CSV)</h3>
          <button type="button" className="iconbtn" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        <div className="dlg-b">
          <p className="hint" style={{ fontSize: 13 }}>
            Products must already exist. Use the <b>#id</b> shown in the library. Columns: <code>{CSV_COLUMNS.join(",")}</code>.
            Leave a cell empty to keep the current value.
          </p>
          {error && <p className="err" role="alert">{error}</p>}
          <label className="f">CSV
            <textarea rows={7} spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} placeholder={CSV_COLUMNS.join(",")} />
          </label>
          <input type="file" accept=".csv,text/csv" aria-label="Choose a CSV file" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()); }} />
          {report && (
            <ul className="csvres" aria-live="polite">
              <li><b>{done} updated, {report.length - done} skipped.</b></li>
              {report.map((l) => (
                <li key={l.line} style={{ color: l.ok ? "var(--ok)" : "var(--bad)" }}>Line {l.line}: {l.text}</li>
              ))}
            </ul>
          )}
        </div>
        <div className="dlg-f">
          <button type="button" className="btn" onClick={onClose}>Close</button>
          <button className="btn primary" disabled={busy || !text.trim()}>Import</button>
        </div>
      </form>
    </dialog>
  );
}
