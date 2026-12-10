// The data adapter interface (CLAUDE.md §5). Tools never read files or databases directly; they call this.
// FakeAqmsAdapter (JSON files) still implements this for tests/dev. PostgresAuditCapaAdapter (Stage B,
// built + verified against the real audit_capa schema on 2026-12-09) is the real one.
//
// Changed to async here (the fake adapter's methods were synchronous since its data sits in memory) —
// this was always flagged as the expected Stage B change (see the original handover doc, section 7):
// "a contained change, but it does touch the tools." It touches every tool handler in apps/audit-capa.ts.
//
// Added getCapasForAudit(), not in the original interface: verified directly against the real data that
// a CAPA can never be reliably tied to one specific checkpoint (0 of 38 real CAPA rows have question_id
// populated) — so CAPAs are exposed per-audit here instead of forced onto a ResultRow via finding_no/
// capa_status (both of which a real adapter can only ever return as null).

import type { Audit, Auditor, ChecklistTemplate, Depot, ResultRow } from "../core/types";

/** A pre-filter an adapter may use to fetch less (Stage B). Core re-applies the full scope afterwards. */
export type AuditFilter = {
  depotIds?: readonly string[];
  auditorId?: string;
  includeInactive?: boolean;
};

export type CapaStatus = "open" | "closed";

/** Audit-level CAPA data — see the note above on why this isn't attached to a single checkpoint. */
export type Capa = {
  audit_id: string;
  capa_no: string;
  finding_no: string;
  status: CapaStatus;
  observation: string | null;
  action_plan: string | null;
  target_date: string | null;
  closure_date: string | null;
};

export interface AqmsAdapter {
  /** Date the data was generated / read (YYYY-MM-DD). */
  asOf(): string;
  getTemplate(): ChecklistTemplate;
  /** Full depot records. They include fields the assistant must never show; core trims them. */
  listDepots(): Promise<Depot[]>;
  listAuditors(): Promise<Auditor[]>;
  listAudits(filter?: AuditFilter): Promise<Audit[]>;
  getAudit(id: string): Promise<Audit | undefined>;
  /** One row per checkpoint, in template order. finding_no/capa_status are always null — see getCapasForAudit. */
  getResults(auditId: string): Promise<ResultRow[]>;
  getCapasForAudit(auditId: string): Promise<Capa[]>;
}
