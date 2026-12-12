// Period presets (CLAUDE.md §8). A period filters on the AUDIT DATE.
// Quarters and years follow the Indian financial year (April–March): Q1 = Apr–Jun, Q2 = Jul–Sep,
// Q3 = Oct–Dec, Q4 = Jan–Mar; this_year = the current financial year. All dates are YYYY-MM-DD strings.

export const PERIODS = ["this_month", "last_month", "last_30_days", "this_quarter", "this_year"] as const;
export type Period = (typeof PERIODS)[number];

export type DateRange = { from: string; to: string }; // both inclusive

function iso(y: number, monthIndex: number, day: number): string {
  // Date.UTC handles overflow (month 12 → next January, day 0 → last day of the previous month).
  return new Date(Date.UTC(y, monthIndex, day)).toISOString().slice(0, 10);
}

/** Today's date on this machine's clock, YYYY-MM-DD (local time, not UTC). */
export function localToday(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return iso(y, m - 1, d + days);
}

export function periodRange(period: Period, today: string): DateRange {
  const [y, m] = today.split("-").map(Number) as [number, number];
  const mi = m - 1; // 0-based month
  const fyStartYear = m >= 4 ? y : y - 1; // financial year starts on 1 April
  switch (period) {
    case "this_month":
      return { from: iso(y, mi, 1), to: iso(y, mi + 1, 0) };
    case "last_month":
      return { from: iso(y, mi - 1, 1), to: iso(y, mi, 0) };
    case "last_30_days":
      return { from: addDays(today, -29), to: today };
    case "this_quarter": {
      const q = Math.floor(((mi - 3 + 12) % 12) / 3); // 0 = Q1 (Apr–Jun) … 3 = Q4 (Jan–Mar)
      const startMonth = 3 + q * 3; // months from January of the FY start year (may exceed 11)
      return { from: iso(fyStartYear, startMonth, 1), to: iso(fyStartYear, startMonth + 3, 0) };
    }
    case "this_year":
      return { from: iso(fyStartYear, 3, 1), to: iso(fyStartYear + 1, 3, 0) };
  }
}

export function inPeriod(date: string, period: Period | undefined, today: string): boolean {
  if (!period) return true;
  const { from, to } = periodRange(period, today);
  return date >= from && date <= to;
}
