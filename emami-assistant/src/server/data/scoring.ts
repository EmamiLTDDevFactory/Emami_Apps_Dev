// Scoring and status rules for Audit & CAPA (CLAUDE.md §7.5). Pure functions, unit-tested.

import templateJson from "../../../data/aqms/template.json" with { type: "json" };
import type {
  Audit,
  AuditStatus,
  CheckpointStatus,
  ChecklistTemplate,
  ElementId,
  Rating,
  ResultRow,
} from "../core/types";

export const TEMPLATE = templateJson as ChecklistTemplate;

/** Every checkpoint in template order, with its element and section. */
export const CHECKPOINTS = TEMPLATE.elements.flatMap((el) =>
  el.sections.flatMap((sec) =>
    sec.checkpoints.map((cp) => ({
      id: cp.id,
      question: cp.question,
      max_score: cp.max_score,
      element: el.id,
      elementName: el.name,
      section: sec.name,
    })),
  ),
);

const CHECKPOINT_ELEMENT = new Map<string, ElementId>(CHECKPOINTS.map((c) => [c.id, c.element]));

export const TOTAL_MAX = CHECKPOINTS.reduce((s, c) => s + c.max_score, 0); // 135

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** rating null → pending; 3 → compliance; 0–2 → non_compliance (assumed, to confirm with the CQA team). */
export function checkpointStatus(rating: Rating | null): CheckpointStatus {
  if (rating === null) return "pending";
  return rating === 3 ? "compliance" : "non_compliance";
}

export type ElementScore = { element: ElementId; name: string; max: number; actual: number; pct: number };

/** Max / Actual / % per element for one audit's results (pending counts as 0). */
export function elementScores(results: readonly ResultRow[]): ElementScore[] {
  return TEMPLATE.elements.map((el) => {
    const max = el.sections.reduce((s, sec) => s + sec.checkpoints.reduce((t, cp) => t + cp.max_score, 0), 0);
    const actual = results
      .filter((r) => CHECKPOINT_ELEMENT.get(r.checkpoint_id) === el.id)
      .reduce((s, r) => s + (r.actual_score ?? 0), 0);
    return { element: el.id, name: el.name, max, actual, pct: round2((actual / max) * 100) };
  });
}

/** Audit compliance % = sum(actual over all 45) / 135 × 100, 2 decimals, pending = 0. */
export function compliancePct(results: readonly ResultRow[]): number {
  const actual = results.reduce((s, r) => s + (r.actual_score ?? 0), 0);
  return round2((actual / TOTAL_MAX) * 100);
}

/** Overdue = due date < today AND status not completed/closed. Dates are YYYY-MM-DD strings. */
export function isOverdue(audit: Pick<Audit, "due_date" | "status">, today: string): boolean {
  return audit.due_date < today && audit.status !== "completed" && audit.status !== "closed";
}

/** CAPA overdue = finding with capa_status open AND target date < today. */
export function isCapaOverdue(row: Pick<ResultRow, "capa_status" | "target_date">, today: string): boolean {
  return row.capa_status === "open" && row.target_date !== null && row.target_date < today;
}

/**
 * The status an audit must have, given its results and signatures (§7.4):
 * all pending → open; some filled → in_progress; all filled with an open CAPA → capa_open;
 * all filled, all findings closed → completed, or closed when both signatures are done.
 */
export function deriveStatus(
  results: readonly ResultRow[],
  signatures: Pick<Audit, "auditor_signed" | "incharge_signed">,
): AuditStatus {
  const pending = results.filter((r) => r.status === "pending").length;
  if (pending === results.length) return "open";
  if (pending > 0) return "in_progress";
  if (results.some((r) => r.capa_status === "open")) return "capa_open";
  return signatures.auditor_signed && signatures.incharge_signed ? "closed" : "completed";
}
