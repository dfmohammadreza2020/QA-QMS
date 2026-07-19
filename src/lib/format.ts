// Persian (fa-IR) formatting helpers — shared client/server
export function faNum(n: number | string | null | undefined, digits = 0): string {
  const v = typeof n === "string" ? Number(n) : n;
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  return v.toLocaleString("fa-IR", { maximumFractionDigits: digits, minimumFractionDigits: 0 });
}

export function faDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

export function faDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("fa-IR", {
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).format(d);
}

export function faMonth(offsetBack: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() - offsetBack);
  return new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "long" }).format(d);
}

export function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}
