import { useHealth, useMode, useSetMode, type Mode } from "../api/queries";

const MODES: Mode[] = ["add", "remove", "freezer"];
const HINT: Record<Mode, string> = {
  add: "Scans add items to their usual location.",
  remove: "Remove mode. Back to Add after 60 s without a scan.",
  freezer: "Freezer mode. Back to Add after 60 s without a scan.",
};
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export default function Header({ live }: { live: "live" | "offline" }) {
  const health = useHealth();
  const mode = useMode().data?.mode ?? "add";
  const setMode = useSetMode();
  const scanner = health.data?.scanner ?? "disabled"; // absent until the scanner module ships
  const dot = { connected: "", disabled: "grey", disconnected: "off" }[scanner];

  return (
    <div className="hdr">
      <header className="top">
        <span className="status" title="Scanner connection">
          <span className={`dot ${dot}`} />
          {scanner === "disconnected" ? "No scanner" : "Scanner"}
        </span>
        <h1>Brammer kitchen</h1>
        <span className="status" title="Live updates">
          <span className={`dot ${live === "live" ? "" : "off"}`} />
          {live === "live" ? "Live" : "Offline"}
        </span>
      </header>
      <div className="modes" role="group" aria-label="Scan mode">
        {MODES.map((m) => (
          <button key={m} data-mode={m} aria-pressed={m === mode} onClick={() => setMode.mutate(m)}>
            {cap(m)}
          </button>
        ))}
      </div>
      <p className="modehint" aria-live="polite">{HINT[mode]}</p>
      {scanner === "disconnected" && (
        <div className="alert" role="alert">
          <b>Scanner not detected.</b> Check the USB cable on the Pi. You can still type barcodes in the scan box.
        </div>
      )}
    </div>
  );
}
