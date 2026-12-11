// Invented-audit-number guard (Session 7, Ayush). The model is told never to invent audit numbers, but that is
// only a prompt rule. This is the server-side check: a tool call with an `audit_number` argument runs only if that
// number appears in one of the user's own questions in the current conversation (the new question included).
// Otherwise the orchestrator does not call the tool and answers with the "which_audit" template instead.
// Why: an invented number could match one of the user's OWN audits (in scope, so not a leak) and show an audit
// they never asked about. Matching is done after the same normalisation the tools use:
//   full number  → must appear as that full number (any case, spaces around "/" allowed)
//   short forms  → "15", "0015", "#15", "DO 0015", Devanagari / Bengali digits: the number must appear as a
//                  number in a question (also as the last part of a full number the user typed)

import { FULL_AUDIT_NUMBER, normaliseAuditInput } from "../core/auditNumber";

export const AUDIT_GUARD_FLAG = "audit_number_not_asked";

/** True if the audit_number argument `arg` was typed by the user in one of `questions`. */
export function auditNumberAsked(arg: unknown, questions: readonly string[]): boolean {
  if (typeof arg !== "string" && typeof arg !== "number") return true; // not a number at all: the server rejects it as invalid
  const a = normaliseAuditInput(String(arg));
  const text = questions.map(normaliseAuditInput).join("\n");
  if (FULL_AUDIT_NUMBER.test(a)) return text.includes(a);
  const runs = a.match(/\d+/g);
  if (!runs || runs.length !== 1) return false; // no number, or something like "26-11-0013": not what the user typed
  const n = Number(runs[0]);
  return (text.match(/\d+/g) ?? []).some((d) => Number(d) === n);
}
