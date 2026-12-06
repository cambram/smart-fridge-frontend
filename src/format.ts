export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export const fmtDate = (t: string) => new Date(t).toLocaleDateString("en-ZA", { day: "numeric", month: "short" });
export const initials = (name: string) => {
  const w = name.split(/\s+/);
  return (w[0][0] + (w[1]?.[0] ?? w[0][1] ?? "")).toUpperCase();
};
