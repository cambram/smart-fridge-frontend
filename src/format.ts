export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export const fmtDate = (t: string) => new Date(t).toLocaleDateString("en-ZA", { day: "numeric", month: "short" });
export const initials = (name: string) => {
  const w = name.split(/\s+/);
  return (w[0][0] + (w[1]?.[0] ?? w[0][1] ?? "")).toUpperCase();
};
export const fmtTime = (t: string) => new Date(t).toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit" });
export function ago(t: string, now = Date.now()) {
  const m = Math.max(0, Math.round((now - Date.parse(t)) / 60_000));
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
}
