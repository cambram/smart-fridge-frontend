import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { detailText } from "../api/client";
import { CSV_COLUMNS, CSV_TEMPLATE, parseProductCsv } from "../csv";
import { useModal } from "./useModal";

type Line = { line: number; ok: boolean; updated?: boolean; text: string };
const TEMPLATE_HREF = `data:text/csv;charset=utf-8,${encodeURIComponent(CSV_TEMPLATE)}`;

type Props = { onClose: () => void; notify: (text: string, kind?: "ok" | "bad") => void };

export default function CsvImportDialog({ onClose, notify }: Props) {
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
    const parsed = parseProductCsv(text);
    if ("error" in parsed) return setError(parsed.error);
    setBusy(true);
    const out: Line[] = [];
    for (const r of parsed.rows) {
      if ("skip" in r) { out.push({ line: r.line, ok: false, text: `skipped: ${r.skip}` }); continue; }
      // PUT upserts on the normalised barcode: 201 added, 200 updated. A repeat within the file updates the row above it.
      const res = await fetch("/api/products", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(r.body) }).catch(() => null);
      if (!res?.ok) {
        out.push({ line: r.line, ok: false, text: `skipped: ${res ? detailText(await res.json().catch(() => null), res.statusText) : "network error"}` });
        continue;
      }
      const updated = res.status === 200;
      out.push({ line: r.line, ok: true, updated, text: `${updated ? "updated" : "added"} ${r.body.name}` });
    }
    setReport(out);
    setBusy(false);
    const updated = out.filter((l) => l.updated).length;
    const added = out.filter((l) => l.ok).length - updated;
    const invalid = out.length - added - updated;
    notify(
      [`${added} added`, updated && `${updated} updated`, invalid && `${invalid} skipped (invalid)`].filter(Boolean).join(" · "),
      added + updated ? "ok" : "bad",
    );
    void qc.invalidateQueries();
  }

  const done = report?.filter((l) => l.ok).length ?? 0;
  return (
    <dialog ref={ref} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="dlg-h">
          <h3>Import products (CSV)</h3>
          <button type="button" className="iconbtn" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        <div className="dlg-b">
          <p className="hint" style={{ fontSize: 13 }}>
            One product per line. <b>barcode</b> and <b>name</b> are required; leave other cells empty if unknown.
            Location is fridge, freezer or pantry. Nutrition is per 100 g. A barcode already in the library updates that product; empty cells keep its current value.{" "}
            <a href={TEMPLATE_HREF} download="library-template.csv">Download template</a>
          </p>
          {error && <p className="err" role="alert">{error}</p>}
          <label className="f">CSV
            <textarea rows={7} spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} placeholder={CSV_COLUMNS.join(",")} />
          </label>
          <input type="file" accept=".csv,text/csv" aria-label="Choose a CSV file" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()); }} />
          {report && (
            <ul className="csvres" aria-live="polite">
              <li><b>{done} imported, {report.length - done} skipped.</b></li>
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
