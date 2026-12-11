// Date ranges for the metrics dashboard. Days are India time (Asia/Kolkata, UTC+05:30, no daylight saving),
// while log timestamps are UTC. Pure functions with no Node imports, so the /admin page can use them too.

export type DateRange = { from: string; to: string }; // YYYY-MM-DD, both inclusive, India time

export const TIME_ZONE_LABEL = "India time";
export const MAX_RANGE_DAYS = 366;

const IST_OFFSET_MS = (5 * 60 + 30) * 60_000;
const DAY_MS = 86_400_000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The India-time day (YYYY-MM-DD) of an instant: a Date or an ISO timestamp. null if unparseable. */
export function indiaDay(t: Date | string): string | null {
  const ms = typeof t === "string" ? Date.parse(t) : t.getTime();
  if (!Number.isFinite(ms)) return null;
  return new Date(ms + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/** "2026-12-08 15:45:12" in India time, for the CSV export. */
export function indiaDateTime(ts: string): string {
  const ms = Date.parse(ts);
  if (!Number.isFinite(ms)) return "";
  return new Date(ms + IST_OFFSET_MS).toISOString().slice(0, 19).replace("T", " ");
}

/** A real calendar date in YYYY-MM-DD form (rejects 2026-02-30). */
export function isDay(s: string): boolean {
  if (!DATE_RE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

/** Every day from `from` to `to`, inclusive. */
export function daysIn(r: DateRange): string[] {
  const out: string[] = [];
  for (let d = r.from; d <= r.to; d = addDays(d, 1)) out.push(d);
  return out;
}

export function rangeLength(r: DateRange): number {
  return Math.round((Date.parse(`${r.to}T00:00:00Z`) - Date.parse(`${r.from}T00:00:00Z`)) / DAY_MS) + 1;
}

/**
 * Query string → range. Missing `from` or `to` means today; both must be real dates, from ≤ to, at most
 * MAX_RANGE_DAYS days. Returns null for anything else (the route answers 400).
 */
export function parseRange(from: string | null, to: string | null, today: string): DateRange | null {
  const r = { from: from || today, to: to || today };
  if (!isDay(r.from) || !isDay(r.to) || r.from > r.to) return null;
  return rangeLength(r) <= MAX_RANGE_DAYS ? r : null;
}

/** The Monday (India time) of the week containing `day`. Weeks run Monday 00:00 to Sunday 23:59 India time. */
export function weekStart(day: string): string {
  const dow = new Date(`${day}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  return addDays(day, -((dow + 6) % 7));
}

/** The instant an India-time day starts (00:00 IST), as a UTC Date. */
export function indiaMidnight(day: string): Date {
  return new Date(Date.parse(`${day}T00:00:00Z`) - IST_OFFSET_MS);
}

export type Preset ="today" | "last_7_days" | "this_month";

export function presetRange(p: Preset, today: string): DateRange {
  if (p === "last_7_days") return { from: addDays(today, -6), to: today };
  if (p === "this_month") return { from: `${today.slice(0, 8)}01`, to: today };
  return { from: today, to: today };
}

/** "8 Dec 2026", "1–8 Dec 2026", "25 Nov – 8 Dec 2026", "25 Dec 2025 – 8 Jan 2026". */
export function describeRange(r: DateRange): string {
  const [fy, fm, fd] = r.from.split("-").map(Number) as [number, number, number];
  const [ty, tm, td] = r.to.split("-").map(Number) as [number, number, number];
  const mon = (m: number) => MONTHS[m - 1];
  if (r.from === r.to) return `${td} ${mon(tm)} ${ty}`;
  if (fy === ty && fm === tm) return `${fd}–${td} ${mon(tm)} ${ty}`;
  if (fy === ty) return `${fd} ${mon(fm)} – ${td} ${mon(tm)} ${ty}`;
  return `${fd} ${mon(fm)} ${fy} – ${td} ${mon(tm)} ${ty}`;
}
