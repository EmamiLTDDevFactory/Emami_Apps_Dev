// Real, read-only Postgres adapter for Audit & CAPA (audit_capa schema). Every query below is a
// plain SELECT — this adapter has no way to write, update, or delete anything in the database.
//
// Built against the REAL dev schema, verified directly (read-only queries, 2026-12-09), not
// assumed from the prototype's fake-data design. Known, documented gaps from that verification:
//   - No separate depots/auditors tables exist — "depot"/"auditor" are plain text columns on
//     audits/users, so listDepots()/listAuditors() are derived (DISTINCT), not real master data.
//   - Depot metadata (address, phone, FSSAI licence, GSTIN) doesn't exist in this schema at all.
//     Left as "" — harmless, since the original type already marks these "never returned by the
//     assistant" (stripped by the existing field-visibility layer before reaching anyone anyway).
//   - audits.purpose and audits.layout_displayed have no real equivalent column; always "" / null,
//     never fabricated.
//   - CAPA rows cannot be tied to one specific checkpoint (question_id/section are 0% populated
//     across all 38 real rows checked) — exposed per-audit via getCapasForAudit() instead of
//     forced onto a ResultRow the data doesn't support (see adapter.ts for why).
//   - No getTemplate() implementation yet: there's no canonical stored template, only each audit's
//     own copy of its checklist (section/category/parameter per item). This adapter does not
//     implement getTemplate() — tools that need it (checklist_items) are not yet wired to this
//     adapter; this is a known, open gap, not a silent guess.
//
// Env vars (same names as the real app's own .env, so this can reuse the exact same credentials
// on the server): PGHOST, PGPORT, PGDATABASE, PGUSER, PGPASSWORD.
//
// Verified end-to-end against the real dev database on 2026-12-09: listDepots (6 real depots),
// listAuditors (6 real auditors), listAudits (23 real audits), getAudit/getResults/getCapasForAudit
// against a known real audit (45 checklist results: 41 compliance / 4 non-compliance, matching
// exactly 4 real CAPAs).

import { Pool } from "pg";
import type { Audit, AuditStatus, AuditType, Auditor, CheckpointStatus, Depot, ResultRow } from "../core/types";
import type { AqmsAdapter, AuditFilter, Capa, CapaStatus } from "./adapter";

function toDateString(value: unknown): string {
  if (!value) return "";
  const d = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

function mapAuditType(raw: string): AuditType {
  return raw === "Desktop" ? "desktop" : "onsite"; // only "Onsite"/"Desktop" seen in real data
}

// Real values confirmed (2026-12-09): Open, In Progress, Closed, CAPA Open. "completed" is part
// of the type for forward-compatibility but has never been observed in real data.
function mapAuditStatus(raw: string): AuditStatus {
  const table: Record<string, AuditStatus> = {
    Open: "open",
    "In Progress": "in_progress",
    Closed: "closed",
    "CAPA Open": "capa_open",
  };
  return table[raw] ?? "open";
}

// Real values confirmed: Open, Closed, Sent Back. The type only has open/closed — "Sent Back"
// (a CAPA kicked back for rework) is mapped to "open" since it's still unresolved, not a guess.
function mapCapaStatus(raw: string): CapaStatus {
  return raw === "Closed" ? "closed" : "open";
}

function mapCheckpointStatus(actualScore: number | null, maxScore: number | null): CheckpointStatus {
  if (actualScore === null || actualScore === undefined) return "pending";
  if (maxScore !== null && maxScore !== undefined && actualScore >= maxScore) return "compliance";
  return "non_compliance";
}

export class PostgresAuditCapaAdapter implements AqmsAdapter {
  private readonly pool: Pool;
  private readonly generatedAt = new Date().toISOString().slice(0, 10);

  constructor(pool?: Pool) {
    this.pool = pool ?? new Pool({
      host: process.env.PGHOST,
      port: Number(process.env.PGPORT),
      database: process.env.PGDATABASE,
      user: process.env.PGUSER,
      password: process.env.PGPASSWORD,
    });
  }

  asOf(): string {
    return this.generatedAt;
  }

  // Not implemented — see the file header. No canonical real source to read this from yet.
  getTemplate(): never {
    throw new Error("PostgresAuditCapaAdapter.getTemplate() is not implemented — no real source for a canonical template exists yet");
  }

  async listDepots(): Promise<Depot[]> {
    const { rows } = await this.pool.query<{ depot: string }>(
      `SELECT DISTINCT depot FROM audit_capa.users WHERE depot IS NOT NULL AND depot <> '' ORDER BY depot`
    );
    return rows.map((r) => ({
      id: r.depot,
      name: r.depot,
      city: "",
      address: "",
      incharge_name: "",
      incharge_phone: "",
      fssai_licence_no: "",
      gstin_no: "",
      fssai_valid_till: "",
    }));
  }

  async listAuditors(): Promise<Auditor[]> {
    const { rows } = await this.pool.query<{ name: string }>(
      `SELECT name FROM audit_capa.users WHERE is_auditor = true ORDER BY name`
    );
    // id = name here, not the users.id — audits.auditor stores the auditor's name directly (no
    // numeric reference column exists on audits), so this must match what Audit.auditor_id
    // actually contains for lookups (auditorNames.get(a.auditor_id)) to resolve at all. Verified
    // the initial version (id = users.id) silently produced a blank auditor name on every row.
    return rows.map((r) => ({ id: r.name, name: r.name }));
  }

  async listAudits(filter: AuditFilter = {}): Promise<Audit[]> {
    const clauses: string[] = [];
    const params: unknown[] = [];
    if (!filter.includeInactive) clauses.push(`(is_active IS NULL OR is_active = true)`);
    if (filter.depotIds?.length) {
      params.push(filter.depotIds as string[]);
      clauses.push(`depot = ANY($${params.length})`);
    }
    if (filter.auditorId) {
      params.push(filter.auditorId);
      clauses.push(`auditor = $${params.length}`);
    }
    const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const { rows } = await this.pool.query(
      `SELECT id, audit_no, audit_type, depot, auditor, created_date, audit_date, due_date,
              status, is_active, auditor_signature_submitted, depot_signature_submitted, compliance
       FROM audit_capa.audits ${where} ORDER BY id DESC`,
      params
    );
    return rows.map(this.mapAuditRow);
  }

  async getAudit(id: string): Promise<Audit | undefined> {
    const { rows } = await this.pool.query(
      `SELECT id, audit_no, audit_type, depot, auditor, created_date, audit_date, due_date,
              status, is_active, auditor_signature_submitted, depot_signature_submitted, compliance
       FROM audit_capa.audits WHERE id = $1`,
      [id]
    );
    return rows[0] ? this.mapAuditRow(rows[0]) : undefined;
  }

  async getResults(auditId: string): Promise<ResultRow[]> {
    const { rows } = await this.pool.query<{ checklist: unknown }>(
      `SELECT checklist FROM audit_capa.audits WHERE id = $1`,
      [auditId]
    );
    const checklist = (rows[0]?.checklist as any[]) ?? [];
    return checklist.map((item) => ({
      audit_id: auditId,
      checkpoint_id: String(item.id),
      rating: (item.status ?? null) as ResultRow["rating"],
      actual_score: item.actualScore ?? null,
      status: mapCheckpointStatus(item.actualScore ?? null, item.maxScore ?? null),
      observation: item.observation || null,
      action_plan: item.actionPlan || null,
      responsibility: item.responsibility || null,
      target_date: item.targetDate || null,
      // Always null — verified 0% of real CAPA rows link to a specific checkpoint. See getCapasForAudit().
      finding_no: null,
      capa_status: null,
      // Real data carries this directly on the item — no separate template to cross-reference (see
      // the ResultRow type's own comment on why this can't go through the static template lookup).
      element_name: item.category || undefined,
      section: item.section || undefined,
      question: item.parameter || undefined,
      max_score: typeof item.maxScore === "number" ? item.maxScore : undefined,
    }));
  }

  async getCapasForAudit(auditId: string): Promise<Capa[]> {
    const { rows } = await this.pool.query(
      `SELECT capa_no, finding_no, status, observation, action_plan, target_date, closure_date
       FROM audit_capa.capas WHERE audit_id = $1 ORDER BY id`,
      [auditId]
    );
    return rows.map((r) => ({
      audit_id: auditId,
      capa_no: r.capa_no ?? "",
      finding_no: r.finding_no ?? "",
      status: mapCapaStatus(r.status ?? ""),
      observation: r.observation || null,
      action_plan: r.action_plan || null,
      target_date: toDateString(r.target_date) || null,
      closure_date: toDateString(r.closure_date) || null,
    }));
  }

  private mapAuditRow = (r: any): Audit => ({
    id: String(r.id),
    audit_number: r.audit_no ?? "",
    audit_type: mapAuditType(r.audit_type ?? ""),
    depot_id: r.depot ?? "",
    auditor_id: r.auditor ?? "",
    creation_date: toDateString(r.created_date),
    audit_date: toDateString(r.audit_date),
    due_date: toDateString(r.due_date),
    purpose: "", // no equivalent real column — never fabricated
    status: mapAuditStatus(r.status ?? ""),
    active: r.is_active !== false, // NULL means active (per the app's own migration comment)
    layout_displayed: null, // not tracked in the real schema
    auditor_signed: !!r.auditor_signature_submitted,
    incharge_signed: !!r.depot_signature_submitted,
    compliance_pct: r.compliance === null || r.compliance === undefined ? 0 : Number(r.compliance),
  });
}
