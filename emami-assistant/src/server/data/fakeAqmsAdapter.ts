// FakeAqmsAdapter: serves the fake AQMS data (CLAUDE.md §7.4), either from an in-memory object (tests use
// generateAqmsData("2026-12-04")) or from the JSON files written by `npm run seed`.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { AqmsData, Audit, Auditor, ChecklistTemplate, Depot, ResultRow } from "../core/types";
import type { AqmsAdapter, AuditFilter, Capa } from "./adapter";
import { TEMPLATE } from "./scoring";

export class FakeAqmsAdapter implements AqmsAdapter {
  private readonly resultsByAudit = new Map<string, ResultRow[]>();

  constructor(private readonly data: AqmsData) {
    for (const r of data.results) {
      const list = this.resultsByAudit.get(r.audit_id) ?? [];
      list.push(r);
      this.resultsByAudit.set(r.audit_id, list);
    }
  }

  /** Reads depots.json, audits.json and results.json from `dir` (default: data/aqms). */
  static fromFiles(dir = join(process.cwd(), "data", "aqms")): FakeAqmsAdapter {
    const read = (name: string) => JSON.parse(readFileSync(join(dir, name), "utf8"));
    const depots = read("depots.json") as { asOf: string; depots: Depot[]; auditors: Auditor[] };
    const audits = read("audits.json") as { audits: Audit[] };
    const results = read("results.json") as { results: ResultRow[] };
    return new FakeAqmsAdapter({
      asOf: depots.asOf,
      depots: depots.depots,
      auditors: depots.auditors,
      audits: audits.audits,
      results: results.results,
    });
  }

  asOf(): string {
    return this.data.asOf;
  }

  getTemplate(): ChecklistTemplate {
    return TEMPLATE;
  }

  async listDepots(): Promise<Depot[]> {
    return this.data.depots.map((d) => ({ ...d }));
  }

  async listAuditors(): Promise<Auditor[]> {
    return this.data.auditors.map((a) => ({ ...a }));
  }

  async listAudits(filter: AuditFilter = {}): Promise<Audit[]> {
    return this.data.audits
      .filter((a) => filter.includeInactive || a.active)
      .filter((a) => !filter.depotIds || filter.depotIds.includes(a.depot_id))
      .filter((a) => !filter.auditorId || a.auditor_id === filter.auditorId)
      .map((a) => ({ ...a }));
  }

  async getAudit(id: string): Promise<Audit | undefined> {
    const a = this.data.audits.find((x) => x.id === id);
    return a ? { ...a } : undefined;
  }

  async getResults(auditId: string): Promise<ResultRow[]> {
    return (this.resultsByAudit.get(auditId) ?? []).map((r) => ({ ...r }));
  }

  /** Fake data predates finding_no/capa_status being split out of ResultRow — derive it back here so
   * fake-data tests/dev still see CAPAs, instead of claiming every audit has zero (misleading either way,
   * but this keeps existing fake-data behavior rather than silently changing it). */
  async getCapasForAudit(auditId: string): Promise<Capa[]> {
    return (this.resultsByAudit.get(auditId) ?? [])
      .filter((r) => r.finding_no && r.capa_status)
      .map((r) => ({
        audit_id: auditId,
        capa_no: r.finding_no ?? "",
        finding_no: r.finding_no ?? "",
        status: (r.capa_status ?? "open") as Capa["status"],
        observation: r.observation,
        action_plan: r.action_plan,
        target_date: r.target_date,
        closure_date: null,
      }));
  }
}
