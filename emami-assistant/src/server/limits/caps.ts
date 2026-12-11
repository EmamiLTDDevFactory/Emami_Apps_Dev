// Cap rules: which cap applies to a user, whether they are over it, the 80% note, when it resets, and the
// list of changes between two Limits (for the admin-event log). Pure functions.

import { addDays, indiaDay, weekStart } from "../metrics/range";
import type { Lang } from "../core/types";
import { NEAR_CAP_SHARE, type Cap, type CapPair, type Limits, type Period, type Usage } from "./types";

export function effectiveCaps(limits: Limits, userId: string): CapPair {
  const o = limits.users[userId] ?? {};
  return {
    daily: "daily" in o ? (o.daily ?? null) : limits.default.daily,
    weekly: "weekly" in o ? (o.weekly ?? null) : limits.default.weekly,
  };
}

export const hasCap = (c: CapPair) => c.daily !== null || c.weekly !== null;

/**
 * The cap the user has already reached (used ≥ cap), or null. When both are reached the weekly one is named,
 * since it resets later. Checked before the question, so a question that starts under the cap finishes.
 */
export function capReached(caps: CapPair, used: Usage): Period | null {
  if (caps.weekly !== null && used.week >= caps.weekly) return "weekly";
  if (caps.daily !== null && used.day >= caps.daily) return "daily";
  return null;
}

/** The 80% note after an answer: the period with the higher share (daily on a tie), percent capped at 100. */
export function nearCap(caps: CapPair, used: Usage): { period: Period; pct: number } | null {
  const shares: { period: Period; share: number }[] = [];
  if (caps.daily !== null) shares.push({ period: "daily", share: used.day / caps.daily });
  if (caps.weekly !== null) shares.push({ period: "weekly", share: used.week / caps.weekly });
  const top = shares.sort((a, b) => b.share - a.share)[0];
  if (!top || top.share < NEAR_CAP_SHARE) return null;
  return { period: top.period, pct: Math.min(100, Math.floor(top.share * 100)) };
}

/** The Monday (India time) after `now`: when the weekly cap resets. */
export function nextMonday(now: Date): string {
  return addDays(weekStart(indiaDay(now)!), 7);
}

const LOCALES: Record<Lang, string> = { en: "en-IN", hi: "hi-IN", bn: "bn-IN" };

/** "14 December" / "14 दिसंबर" / "১৪ ডিসেম্বর": the full month name in the user's language (weekly cap message; Ayush). */
export function formatResetDate(day: string, lang: Lang): string {
  return new Intl.DateTimeFormat(LOCALES[lang], { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
}

/** What a cap is in the change log: a number, "no_limit", or (for a user) "default". */
export type CapValue = number | "no_limit" | "default";
export type LimitChange = { target: string; period: Period; old: CapValue; new: CapValue };

const valueOf = (c: Cap | undefined, isUser: boolean): CapValue => (c === undefined ? (isUser ? "default" : "no_limit") : c === null ? "no_limit" : c);

/** Every (target, period) whose value differs between `before` and `after`. target = "default" or a user id. */
export function diffLimits(before: Limits, after: Limits): LimitChange[] {
  const out: LimitChange[] = [];
  const periods: Period[] = ["daily", "weekly"];
  for (const p of periods) {
    const o = valueOf(before.default[p], false);
    const n = valueOf(after.default[p], false);
    if (o !== n) out.push({ target: "default", period: p, old: o, new: n });
  }
  const ids = [...new Set([...Object.keys(before.users), ...Object.keys(after.users)])].sort();
  for (const id of ids) {
    for (const p of periods) {
      const b = before.users[id];
      const a = after.users[id];
      const o = valueOf(b && p in b ? (b[p] ?? null) : undefined, true);
      const n = valueOf(a && p in a ? (a[p] ?? null) : undefined, true);
      if (o !== n) out.push({ target: id, period: p, old: o, new: n });
    }
  }
  return out;
}
