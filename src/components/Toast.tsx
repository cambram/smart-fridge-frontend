import { useEffect } from "react";

export type ToastMsg = { text: string; kind: "ok" | "bad"; n: number };

/** Bottom toast; `n` changes per message so repeats restart the timer. */
export default function Toast({ msg, onDone }: { msg: ToastMsg | null; onDone: () => void }) {
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(onDone, 3500);
    return () => clearTimeout(t);
  }, [msg, onDone]);
  return <div className={`toast ${msg ? `show ${msg.kind}` : ""}`} role="status" aria-live="polite">{msg?.text}</div>;
}
