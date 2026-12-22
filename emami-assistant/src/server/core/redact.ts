// Output safety net (CLAUDE.md §2). Every string sent to the UI/CLI passes through redact():
// phone-like numbers (10+ digits, with or without separators), GSTIN-like codes, 14-digit FSSAI-like numbers
// and any 10+ digit run become "[hidden]". Field trimming should already have removed such data; this is the
// last line of defence, also for the model's free text.

import { render } from "./lang";
import type { Lang } from "./types";

export const HIDDEN = "[hidden]";

/**
 * Kept as-is: audit numbers, finding numbers (F01–F99) and valid ISO dates, so the separators inside them don't
 * join neighbouring digits into a "long number". Exact digit counts, so a protected token can never swallow
 * a digit of a phone number written right next to it.
 *
 * Also kept as-is: SAP expense claim IDs - 10-digit, zero-padded SAP document numbers (e.g. "0000000136",
 * confirmed against real claim data from apps/expense.ts). Matched only when the leading digit is "0", which
 * a real Indian mobile number can never be (TRAI numbering plan: mobile numbers start 6-9) - so this can never
 * un-redact a real phone number, only a claim ID that would otherwise be wrongly swallowed by the 10+-digit
 * MASKS rule below.
 */
const PROTECTED =
  /AUD\/D[OD]\/\d{2}\/\d{2}\/\d{4}(?:\/F\d{2})?|\b(?:19|20)\d{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])\b|\b0\d{9}\b/gi;

const MASKS: RegExp[] = [
  // GSTIN-like: 2 digits, 5 letters, 4 digits, letter, letter/digit, Z, letter/digit (e.g. 19ABCDE1234F1Z5).
  /\b\d{2}[A-Z]{5}\d{4}[A-Z][0-9A-Z]Z[0-9A-Z]\b/gi,
  // The fake licence format used in this prototype's seed data.
  /TEST-(?:FSSAI|GSTIN)-\d+/gi,
  // Phone-like / FSSAI-like / any long number: 10+ digits, optionally separated by spaces, hyphens, dots or brackets.
  /\+?\d(?:[ \t\-.()]{0,3}\d){9,}/g,
];

function maskSegment(text: string): string {
  return MASKS.reduce((s, re) => s.replace(re, HIDDEN), text);
}

export function redact(text: string): string {
  let out = "";
  let last = 0;
  for (const m of text.matchAll(PROTECTED)) {
    out += maskSegment(text.slice(last, m.index)) + m[0];
    last = m.index + m[0].length;
  }
  return out + maskSegment(text.slice(last));
}

/** Redacts every string (and any integer of 10+ digits) inside a value, returning a copy. */
export function redactDeep<T>(value: T): T {
  if (typeof value === "string") return redact(value) as T;
  if (typeof value === "number" && Number.isFinite(value) && Math.abs(value) >= 1e9) return HIDDEN as T;
  if (Array.isArray(value)) return value.map((v) => redactDeep(v)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, redactDeep(v)])) as T;
  }
  return value;
}

export const NO_TOOL_MAX_CHARS = 300;

/**
 * What to show when the model answers without calling a tool (CLAUDE.md §5): its text only if it is
 * ≤ 300 characters and contains no digits in any script (stops invented counts); otherwise the help
 * template. `helpKey` lets the caller pick an app-appropriate "help" variant (e.g. "help.expense")
 * instead of always the audit-capa-worded default - added once an Expense user hitting this path
 * was shown "I can help with your audits and CAPAs", which made no sense for their app.
 */
export function noToolReply(text: string, lang: Lang, helpKey = "help"): string {
  const t = text.trim();
  if (t.length > 0 && t.length <= NO_TOOL_MAX_CHARS && !/\p{Nd}/u.test(t)) return redact(t);
  return render(helpKey, {}, lang);
}
