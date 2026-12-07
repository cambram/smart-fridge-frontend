import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { ApiError, api } from "../api/client";
import { CSV_COLUMNS, CSV_TEMPLATE, parseProductCsv } from "../csv";
import { useModal } from "./useModal";

type Line = { line: number; ok: boolean; exists?: boolean; text: string };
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
      try {
        await api("POST", "/products", r.body);
        out.push({ line: r.line, ok: true, text: `added ${r.body.name}` });
      } catch (err) {
        // The server normalises the barcode first, so this also catches repeats within the file.
        const exists = err instanceof ApiError && err.message === "barcode already exists";
        out.push({ line: r.line, ok: false, exists, text: exists ? `skipped: ${r.body.barcode} already in library` : `skipped: ${(err as Error).message}` });
      }
    }
    setReport(out);
    setBusy(false);
    const added = out.filter((l) => l.ok).length;
    const existing = out.filter((l) => l.exists).length;
    const invalid = out.length - added - existing;
    notify(
      [`${added} added`, existing && `${existing} skipped (already in library)`, invalid && `${invalid} skipped (invalid)`].filter(Boolean).join(" · "),
      added ? "ok" : "bad",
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
            Location is fridge, freezer or pantry. Nutrition is per 100 g. Barcodes already in the library are skipped.{" "}
            <a href={TEMPLATE_HREF} download="library-template.csv">Download template</a>
          </p>
          {error && <p className="err" role="alert">{error}</p>}
          <label className="f">CSV
            <textarea rows={7} spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} placeholder={CSV_COLUMNS.join(",")} />
          </label>
          <input type="file" accept=".csv,text/csv" aria-label="Choose a CSV file" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()); }} />
          {report && (
            <ul className="csvres" aria-live="polite">
              <li><b>{done} added, {report.length - done} skipped.</b></li>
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
