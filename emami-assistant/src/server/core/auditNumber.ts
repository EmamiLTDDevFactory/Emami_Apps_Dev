// Audit number parsing and matching (CLAUDE.md §8). Accepts the full number (AUD/DO/26/08/0015), the last
// 4 digits ("0015"), a plain number ("15", "#15", "no. 15"), a type + number ("DO 0015") and Devanagari /
// Bengali digits. Matching only ever looks at the audits it is given: callers pass the user's SCOPED audits,
// so an audit outside the scope is indistinguishable from one that does not exist.

import { toAsciiDigits } from "./lang";

export const FULL_AUDIT_NUMBER = /^AUD\/(DO|DD)\/\d{2}\/\d{2}\/\d{4}$/;

export type AuditMatch<T> = { kind: "one"; audit: T } | { kind: "many"; audits: T[] } | { kind: "none" };

export function normaliseAuditInput(input: string): string {
  return toAsciiDigits(input).trim().toUpperCase().replace(/\s*\/\s*/g, "/");
}

export function resolveAuditNumber<T extends { audit_number: string }>(input: string, audits: readonly T[]): AuditMatch<T> {
  const s = normaliseAuditInput(input);
  let matches: T[] = [];

  if (FULL_AUDIT_NUMBER.test(s)) {
    matches = audits.filter((a) => a.audit_number.toUpperCase() === s);
  } else {
    const plain = s.match(/^(?:AUDIT\s*)?(?:NO\.?\s*|NUMBER\s*)?#?\s*(\d{1,4})$/);
    const typed = s.match(/^(?:AUD[\s/-]*)?(DO|DD)[\s/-]*(\d{1,4})$/);
    if (plain?.[1]) {
      const seq = plain[1].padStart(4, "0");
      matches = audits.filter((a) => a.audit_number.endsWith(`/${seq}`));
    } else if (typed?.[1] && typed[2]) {
      const seq = typed[2].padStart(4, "0");
      matches = audits.filter((a) => a.audit_number.startsWith(`AUD/${typed[1]}/`) && a.audit_number.endsWith(`/${seq}`));
    }
  }

  if (matches.length === 1 && matches[0]) return { kind: "one", audit: matches[0] };
  if (matches.length > 1) return { kind: "many", audits: matches };
  return { kind: "none" };
}
