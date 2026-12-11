// Audit & CAPA (AQMS) tools (CLAUDE.md §8). All read-only.
// Every handler goes through core: it re-checks the user's role (requireAqmsRole), reads only scoped audits
// (scopeAudits), resolves audit numbers inside that scope only, and trims fields before returning.
// registry.runTool repeats the role check and field trimming (defence in depth).
// Averages count only fully scored audits (CAPA Open, Completed, Closed): Ayush's decision 1, Session 3.
//
// Adapted 2026-12-09 for the real Postgres adapter (async data access) in three ways, each verified
// against the real audit_capa schema, not guessed:
//   1. Every ctx.data.*() call is now awaited — the original fake adapter was synchronous; a real
//      database adapter can't be (this was always flagged as the expected Stage B change).
//   2. open_capas / depot_compliance_ranking no longer read CAPA status off ResultRow.capa_status —
//      verified that's always null from a real adapter (0 of 38 real CAPA rows link to one specific
//      checkpoint). They now call ctx.data.getCapasForAudit() instead, which is accurate to what the
//      real data actually supports (CAPAs per audit, not per checkpoint).
//   3. Element/section/question text now prefers each ResultRow's own element_name/section/question
//      (set directly by the real adapter from the real checklist data) over the static demo
//      template's lookup table — verified the real checklist's numeric ids (1, 2, 3…) never match
//      the template's lettered ids (B01, B02…), so the old lookup-by-id approach would have silently
//      shown blank question text for every real finding.

import { z } from "zod";
import { resolveAuditNumber } from "../core/auditNumber";
import { PERIODS, addDays, inPeriod, type Period } from "../core/dates";
import { columns, type ColumnKey } from "../core/lang";
import { aqmsAccess, requireAqmsRole, scopeAudits, trimResult } from "../core/policy";
import type {
  AppDef,
  AqmsRole,
  Audit,
  AuditStatus,
  Depot,
  ElementId,
  FieldRole,
  ResultRow,
  ToolContext,
  ToolDef,
  ToolResult,
} from "../core/types";
import type { AuditFilter, Capa } from "../data/adapter";
import { CHECKPOINTS, TEMPLATE, isOverdue, round2 } from "../data/scoring";

// ---------- Constants ----------

export const URLS = {
  app: "/apps/audit-capa",
  list: "/apps/audit-capa/audits",
  checklist: (auditId: string) => `/apps/audit-capa/annexure1/${auditId}`,
};

const ALL_ROLES: AqmsRole[] = ["depot", "auditor", "admin"];
const STATUSES = ["open", "in_progress", "capa_open", "completed", "closed"] as const satisfies readonly AuditStatus[];
export const ELEMENT_IDS = ["building_premises", "safety", "general_hygiene"] as const satisfies readonly ElementId[];
const SCORED_STATUSES: readonly AuditStatus[] = ["capa_open", "completed", "closed"];
export const ADMIN_ONLY_ARGS = ["depot", "include_deactivated"] as const;

const CHECKPOINT_BY_ID = new Map(CHECKPOINTS.map((c) => [c.id, c]));
const RATING_LABEL = new Map(TEMPLATE.rating_options.map((o) => [o.value, o.label]));

/** Fully scored = all 45 checkpoints rated. Only these count towards averages. */
export function isScored(a: Pick<Audit, "status">): boolean {
  return SCORED_STATUSES.includes(a.status);
}

/** Prefers the ResultRow's own element/section/question (real adapter) over the static template
 * lookup by checkpoint_id (fake adapter — real ids never match the template's lettered ids). */
function checkpointMeta(r: Pick<ResultRow, "checkpoint_id" | "element_name" | "section" | "question">) {
  const cp = CHECKPOINT_BY_ID.get(r.checkpoint_id);
  return {
    elementName: r.element_name ?? cp?.elementName ?? "",
    section: r.section ?? cp?.section ?? "",
    question: r.question ?? cp?.question ?? "",
  };
}

/** Max/actual/% per element, grouped by the real element name string directly (works whether that
 * name came from the real adapter or the static template — both are plain strings either way). */
function realElementScores(results: readonly ResultRow[]): { element: string; max: number; actual: number; pct: number }[] {
  const groups = new Map<string, { max: number; actual: number }>();
  for (const r of results) {
    const { elementName } = checkpointMeta(r);
    const cp = CHECKPOINT_BY_ID.get(r.checkpoint_id);
    const max = r.max_score ?? cp?.max_score ?? 3;
    const g = groups.get(elementName) ?? { max: 0, actual: 0 };
    g.max += max;
    g.actual += r.actual_score ?? 0;
    groups.set(elementName, g);
  }
  return [...groups.entries()].map(([element, g]) => ({
    element,
    max: g.max,
    actual: g.actual,
    pct: g.max > 0 ? round2((g.actual / g.max) * 100) : 0,
  }));
}

/** CAPA overdue = open AND target date is in the past. Same rule as the original isCapaOverdue,
 * just reading Capa's own field name (status) instead of ResultRow's (capa_status). */
function isCapaOverdue(capa: Pick<Capa, "status" | "target_date">, today: string): boolean {
  return capa.status === "open" && capa.target_date !== null && capa.target_date < today;
}

// ---------- Field lists per role (layer 3) ----------

const AUDIT_ROW: ColumnKey[] = [
  "audit_number", "creation_date", "audit_date", "due_date", "overdue", "depot", "auditor", "audit_type", "compliance_pct", "status",
];
const MATCH_ROW: ColumnKey[] = ["audit_number", "audit_type", "depot", "audit_date", "status"];
const GENERAL = [
  "audit_number", "depot", "audit_type", "purpose", "status", "creation_date", "audit_date", "due_date", "overdue",
  "auditor", "incharge_name", "layout_displayed", "fssai_valid_till", "fssai_state",
].map((k) => `general.${k}`);
const FINDING_ROW: ColumnKey[] = [
  "finding_no", "element", "section", "checkpoint_id", "checkpoint", "rating", "observation", "action_plan", "responsibility",
  "target_date", "capa_status", "capa_overdue",
];
// No element/checkpoint here (unlike the original) — a CAPA can't be tied to one specific
// checkpoint in the real data (see file header, point 2), so there's nothing real to show there.
const CAPA_ROW: ColumnKey[] = ["finding_no", "audit_number", "depot", "observation", "action_plan", "target_date", "capa_overdue"];
const PENDING_ROW: ColumnKey[] = ["checkpoint_id", "element", "section", "checkpoint"];
const ELEMENT_ROW: ColumnKey[] = ["element", "avg_pct", "scored_audits", "weakest_checkpoint", "weakest_non_compliances"];
const SUMMARY_ROW: ColumnKey[] = [
  "total", "open", "in_progress", "capa_open", "completed", "closed", "overdue", "avg_compliance", "scored_audits",
];
const CHECKLIST_ROW: ColumnKey[] = ["checkpoint_id", "element", "section", "question", "max_score"];
const RANKING_ROW: ColumnKey[] = ["rank", "depot", "avg_compliance", "scored_audits", "audits", "overdue_audits", "open_capas"];

/** The same field list for depot, auditor and admin, plus admin-only extras. */
function fieldsFor(keys: readonly string[], adminExtra: readonly string[] = []): Partial<Record<FieldRole, readonly string[]>> {
  return { depot: keys, auditor: keys, admin: [...keys, ...adminExtra] };
}

// ---------- Helpers ----------

/** Wraps a handler with the role re-check and field trimming (defence in depth inside the handler itself). */
function aqmsTool<S extends z.ZodType>(def: ToolDef<S> & { roles: AqmsRole[] }): ToolDef<S> {
  const inner = def.handler;
  return {
    ...def,
    handler: async (args, ctx) => {
      const role = requireAqmsRole(ctx.user, def.roles);
      return trimResult(await inner(args, ctx), def.fields[role] ?? []);
    },
  };
}

type Lookups = { depots: Map<string, Depot>; auditorNames: Map<string, string> };

async function lookups(ctx: ToolContext): Promise<Lookups> {
  const [depots, auditors] = await Promise.all([ctx.data.listDepots(), ctx.data.listAuditors()]);
  return {
    depots: new Map(depots.map((d) => [d.id, d])),
    auditorNames: new Map(auditors.map((a) => [a.id, a.name])),
  };
}

function matchDepotIds(depots: readonly Depot[], text: string): string[] {
  const s = text.trim().toLowerCase();
  return depots
    .filter((d) => [d.id, d.name, d.city, d.name.replace(/\s*depot$/i, "")].some((x) => x.toLowerCase() === s))
    .map((d) => d.id);
}

/**
 * Matches free text against a real auditor's name (case-insensitive). The original version parsed
 * a fake "Auditor 01"/"auditor_01" numbering scheme that doesn't exist in the real data — real
 * auditor_id values are the person's actual name (e.g. "Girish Chand Sharma"), so this needs the
 * real auditor list to match against, not a pattern guess.
 */
function matchAuditorId(text: string, auditors: readonly { id: string; name: string }[]): string | undefined {
  const s = text.trim().toLowerCase();
  return auditors.find((a) => a.name.toLowerCase() === s || a.name.toLowerCase().includes(s))?.id;
}

type ScopeOpts = { includeDeactivated?: boolean; depot?: string; period?: Period };

/** The user's audits (row scope, layer 2), then optional admin depot filter and period filter. */
async function scopedAudits(ctx: ToolContext, opts: ScopeOpts = {}): Promise<Audit[]> {
  const access = aqmsAccess(ctx.user);
  if (!access) return [];
  const isAdmin = access.role === "admin";
  const includeDeactivated = isAdmin && opts.includeDeactivated === true;
  // Pre-filter for the adapter (Stage B: fetch less); scopeAudits re-applies the full rule regardless.
  const filter: AuditFilter = { includeInactive: includeDeactivated };
  if (access.scope.kind === "depot") filter.depotIds = [access.scope.depotId];
  if (access.scope.kind === "auditor") filter.auditorId = access.scope.auditorId;

  let audits = scopeAudits(ctx.user, await ctx.data.listAudits(filter), { includeDeactivated });
  if (isAdmin && opts.depot !== undefined) {
    const ids = matchDepotIds(await ctx.data.listDepots(), opts.depot);
    audits = audits.filter((a) => ids.includes(a.depot_id));
  }
  if (opts.period) audits = audits.filter((a) => inPeriod(a.audit_date, opts.period, ctx.today));
  return audits.sort((a, b) => b.creation_date.localeCompare(a.creation_date) || a.audit_number.localeCompare(b.audit_number));
}

function auditRow(a: Audit, l: Lookups, today: string): Record<string, unknown> {
  return {
    audit_number: a.audit_number,
    creation_date: a.creation_date,
    audit_date: a.audit_date,
    due_date: a.due_date,
    overdue: isOverdue(a, today),
    depot: l.depots.get(a.depot_id)?.name ?? "",
    auditor: l.auditorNames.get(a.auditor_id) ?? "",
    audit_type: a.audit_type,
    compliance_pct: a.compliance_pct,
    status: a.status,
    active: a.active,
    url: URLS.checklist(a.id),
  };
}

function average(values: readonly number[]): number | null {
  return values.length === 0 ? null : round2(values.reduce((s, v) => s + v, 0) / values.length);
}

function base(tool: string, ctx: ToolContext): Pick<ToolResult, "app" | "tool" | "asOf" | "truncated"> {
  return { app: "audit_capa", tool, asOf: ctx.now, truncated: false };
}

function notFound(tool: string, ctx: ToolContext): ToolResult {
  // Identical for "does not exist" and "outside your scope": never reveal that hidden data exists.
  return { ...base(tool, ctx), kind: "list", rows: [], total: 0, summary: { key: "not_found_or_no_access", params: {} }, note: "not_found_or_no_access" };
}

function multipleMatches(tool: string, ctx: ToolContext, audits: Audit[], input: string, l: Lookups): ToolResult {
  const rows = audits.map((a) => auditRow(a, l, ctx.today));
  return {
    ...base(tool, ctx),
    kind: "table",
    columns: columns(MATCH_ROW),
    rows,
    total: rows.length,
    openUrl: URLS.list,
    summary: { key: "multiple_matches", params: { n: rows.length, input } },
    note: "multiple_matches",
  };
}

/** Resolves an audit number within the user's scope. Admins can also reach deactivated audits by number. */
async function resolveInScope(ctx: ToolContext, input: string): Promise<ReturnType<typeof resolveAuditNumber<Audit>>> {
  const isAdmin = aqmsAccess(ctx.user)?.role === "admin";
  return resolveAuditNumber(input, await scopedAudits(ctx, { includeDeactivated: isAdmin }));
}

// ---------- Shared input pieces ----------

const periodArg = z.enum(PERIODS).optional().describe("Audit date period, Indian financial year");
const depotArg = z.string().min(1).max(60).optional().describe("Depot name (admin only)");
const auditNumberArg = z.string().min(1).max(40).describe("Audit number exactly as the user wrote it");
const elementArg = z.enum(ELEMENT_IDS).optional().describe("Checklist element");

// ---------- audit_summary ----------

const auditSummaryInput = z.object({ period: periodArg, depot: depotArg });
const auditSummary = aqmsTool<typeof auditSummaryInput>({
  name: "audit_summary",
  app: "audit_capa",
  description: "Count the user's audits by status, plus overdue audits and average compliance %.",
  input: auditSummaryInput,
  adminOnlyArgs: ["depot"],
  roles: ALL_ROLES,
  fields: fieldsFor(SUMMARY_ROW),
  handler: async (args, ctx) => {
    const audits = await scopedAudits(ctx, { period: args.period, depot: args.depot });
    const count = (s: AuditStatus) => audits.filter((a) => a.status === s).length;
    const scored = audits.filter(isScored);
    const avg = average(scored.map((a) => a.compliance_pct));
    const row = {
      total: audits.length,
      open: count("open"),
      in_progress: count("in_progress"),
      capa_open: count("capa_open"),
      completed: count("completed"),
      closed: count("closed"),
      overdue: audits.filter((a) => isOverdue(a, ctx.today)).length,
      avg_compliance: avg,
      scored_audits: scored.length,
    };
    return {
      ...base("audit_summary", ctx),
      kind: "counts",
      columns: columns(SUMMARY_ROW),
      rows: [row],
      total: audits.length,
      openUrl: URLS.list,
      summary: {
        key: "summary.cards",
        params: {
          total: row.total, open: row.open, in_progress: row.in_progress, capa_open: row.capa_open,
          completed: row.completed, closed: row.closed, overdue: row.overdue, avg: avg ?? "–", scored: scored.length,
        },
      },
    };
  },
});

// ---------- search_audits ----------

const searchAuditsInput = z.object({
  status: z.enum(STATUSES).optional().describe("Audit status"),
  overdue: z.boolean().optional().describe("true = only overdue audits"),
  audit_type: z.enum(["onsite", "desktop"]).optional().describe("Onsite or desktop audit"),
  auditor: z.string().min(1).max(40).optional().describe("Auditor name, e.g. Auditor 01"),
  period: periodArg,
  compliance_below: z.number().min(0).max(100).optional().describe("Scored audits below this compliance %"),
  depot: depotArg,
  include_deactivated: z.boolean().optional().describe("Also show deactivated audits (admin only)"),
});
const searchAudits = aqmsTool<typeof searchAuditsInput>({
  name: "search_audits",
  app: "audit_capa",
  description: "List audits, filtered by status, overdue, type, auditor, period or compliance.",
  input: searchAuditsInput,
  adminOnlyArgs: ADMIN_ONLY_ARGS,
  roles: ALL_ROLES,
  fields: fieldsFor([...AUDIT_ROW, "url"], ["active"]),
  handler: async (args, ctx) => {
    const l = await lookups(ctx);
    let audits = await scopedAudits(ctx, { period: args.period, depot: args.depot, includeDeactivated: args.include_deactivated });
    if (args.status) audits = audits.filter((a) => a.status === args.status);
    if (args.overdue !== undefined) audits = audits.filter((a) => isOverdue(a, ctx.today) === args.overdue);
    if (args.audit_type) audits = audits.filter((a) => a.audit_type === args.audit_type);
    if (args.auditor !== undefined) {
      const candidates = [...l.auditorNames.entries()].map(([id, name]) => ({ id, name }));
      const id = matchAuditorId(args.auditor, candidates);
      audits = audits.filter((a) => a.auditor_id === id);
    }
    if (args.compliance_below !== undefined) {
      const limit = args.compliance_below;
      audits = audits.filter((a) => isScored(a) && a.compliance_pct < limit);
    }
    const rows = audits.map((a) => auditRow(a, l, ctx.today));
    return {
      ...base("search_audits", ctx),
      kind: "table",
      columns: columns([...AUDIT_ROW, "active"]),
      rows,
      total: rows.length,
      openUrl: URLS.list,
      summary: { key: args.overdue === true ? "audits.overdue" : "audits.count", params: { n: rows.length } },
    };
  },
});

// ---------- get_audit_details ----------

function fssaiState(validTill: string, today: string): "valid" | "expiring" | "expired" {
  if (validTill < today) return "expired";
  return validTill <= addDays(today, 30) ? "expiring" : "valid";
}

const auditNumberInput = z.object({ audit_number: auditNumberArg });

const getAuditDetails = aqmsTool<typeof auditNumberInput>({
  name: "get_audit_details",
  app: "audit_capa",
  description: "Show one audit: compliance %, element scores, status, dates and signatures.",
  input: auditNumberInput,
  roles: ALL_ROLES,
  fields: fieldsFor([...GENERAL, "elements", "total", "counts", "signatures", ...MATCH_ROW, "url"], ["general.active"]),
  handler: async (args, ctx) => {
    const match = await resolveInScope(ctx, args.audit_number);
    const l = await lookups(ctx);
    if (match.kind === "none") return notFound("get_audit_details", ctx);
    if (match.kind === "many") return multipleMatches("get_audit_details", ctx, match.audits, args.audit_number, l);
    const a = match.audit;
    const depot = l.depots.get(a.depot_id);
    const results = await ctx.data.getResults(a.id);
    const elements = realElementScores(results);
    const totalMax = elements.reduce((s, e) => s + e.max, 0);
    const totalActual = elements.reduce((s, e) => s + e.actual, 0);
    const pct = totalMax > 0 ? round2((totalActual / totalMax) * 100) : 0;
    const card = {
      general: {
        audit_number: a.audit_number,
        depot: depot?.name ?? "",
        audit_type: a.audit_type,
        purpose: a.purpose,
        status: a.status,
        active: a.active,
        creation_date: a.creation_date,
        audit_date: a.audit_date,
        due_date: a.due_date,
        overdue: isOverdue(a, ctx.today),
        auditor: l.auditorNames.get(a.auditor_id) ?? "",
        incharge_name: depot?.incharge_name ?? "",
        layout_displayed: a.layout_displayed,
        fssai_valid_till: depot?.fssai_valid_till ?? null,
        fssai_state: depot?.fssai_valid_till ? fssaiState(depot.fssai_valid_till, ctx.today) : null,
      },
      elements,
      total: { max: totalMax, actual: totalActual, pct },
      counts: {
        compliance: results.filter((r) => r.status === "compliance").length,
        non_compliance: results.filter((r) => r.status === "non_compliance").length,
        pending: results.filter((r) => r.status === "pending").length,
      },
      signatures: { auditor_signed: a.auditor_signed, incharge_signed: a.incharge_signed },
    };
    return {
      ...base("get_audit_details", ctx),
      kind: "audit_card",
      card,
      total: 1,
      openUrl: URLS.checklist(a.id),
      summary: { key: "audit.details", params: { audit_number: a.audit_number, status: a.status, pct } },
    };
  },
});

// ---------- list_findings ----------

const listFindings = aqmsTool<typeof auditNumberInput>({
  name: "list_findings",
  app: "audit_capa",
  description: "List the failed checkpoints (findings) of one audit, with action plans.",
  input: auditNumberInput,
  roles: ALL_ROLES,
  fields: fieldsFor([...FINDING_ROW, ...MATCH_ROW, "url"]),
  handler: async (args, ctx) => {
    const match = await resolveInScope(ctx, args.audit_number);
    if (match.kind === "none") return notFound("list_findings", ctx);
    if (match.kind === "many") return multipleMatches("list_findings", ctx, match.audits, args.audit_number, await lookups(ctx));
    const a = match.audit;
    const results = await ctx.data.getResults(a.id);
    const rows = results
      .filter((r) => r.status === "non_compliance")
      .map((r) => {
        const meta = checkpointMeta(r);
        return {
          finding_no: r.finding_no, // always null from the real adapter — see file header, point 2
          element: meta.elementName,
          section: meta.section,
          checkpoint_id: r.checkpoint_id,
          checkpoint: meta.question,
          rating: r.rating === null ? null : (RATING_LABEL.get(r.rating) ?? String(r.rating)),
          observation: r.observation,
          action_plan: r.action_plan,
          responsibility: r.responsibility,
          target_date: r.target_date,
          capa_status: r.capa_status, // same — null from the real adapter, see open_capas below instead
          capa_overdue: null,
        };
      });
    return {
      ...base("list_findings", ctx),
      kind: "list",
      columns: columns(FINDING_ROW),
      rows,
      total: rows.length,
      openUrl: URLS.checklist(a.id),
      summary: { key: "findings.count", params: { audit_number: a.audit_number, n: rows.length } },
    };
  },
});

// ---------- open_capas ----------
// Rewritten to call getCapasForAudit() per audit instead of filtering ResultRow.capa_status — the
// original approach would silently return zero results every time against the real adapter (see
// file header, point 2). No element/checkpoint column: a real CAPA isn't tied to one specific
// checkpoint, so there's nothing real to show there (CAPA_ROW was narrowed accordingly above).

const openCapasInput = z.object({
  overdue_only: z.boolean().optional().describe("true = only CAPAs past their target date"),
  depot: depotArg,
});
const openCapas = aqmsTool<typeof openCapasInput>({
  name: "open_capas",
  app: "audit_capa",
  description: "List open CAPAs (unresolved findings) across the user's audits, oldest target date first.",
  input: openCapasInput,
  adminOnlyArgs: ["depot"],
  roles: ALL_ROLES,
  fields: fieldsFor([...CAPA_ROW, "url"]),
  handler: async (args, ctx) => {
    const l = await lookups(ctx);
    const audits = await scopedAudits(ctx, { depot: args.depot });
    const perAudit = await Promise.all(audits.map((a) => ctx.data.getCapasForAudit(a.id)));
    const rows: Record<string, unknown>[] = [];
    audits.forEach((a, i) => {
      for (const capa of perAudit[i]) {
        if (capa.status !== "open") continue;
        const overdue = isCapaOverdue(capa, ctx.today);
        if (args.overdue_only && !overdue) continue;
        rows.push({
          finding_no: capa.finding_no,
          audit_number: a.audit_number,
          depot: l.depots.get(a.depot_id)?.name ?? "",
          observation: capa.observation,
          action_plan: capa.action_plan,
          target_date: capa.target_date,
          capa_overdue: overdue,
          url: URLS.checklist(a.id),
        });
      }
    });
    rows.sort((x, y) => String(x.target_date).localeCompare(String(y.target_date)) || String(x.finding_no).localeCompare(String(y.finding_no)));
    return {
      ...base("open_capas", ctx),
      kind: "list",
      columns: columns(CAPA_ROW),
      rows,
      total: rows.length,
      openUrl: URLS.list,
      summary: { key: "capas.open", params: { n: rows.length, overdue: rows.filter((r) => r.capa_overdue).length } },
    };
  },
});

// ---------- pending_checkpoints ----------

const pendingCheckpoints = aqmsTool<typeof auditNumberInput>({
  name: "pending_checkpoints",
  app: "audit_capa",
  description: "List checkpoints still pending (not yet rated) in one audit.",
  input: auditNumberInput,
  roles: ALL_ROLES,
  fields: fieldsFor([...PENDING_ROW, ...MATCH_ROW, "url"]),
  handler: async (args, ctx) => {
    const match = await resolveInScope(ctx, args.audit_number);
    if (match.kind === "none") return notFound("pending_checkpoints", ctx);
    if (match.kind === "many") return multipleMatches("pending_checkpoints", ctx, match.audits, args.audit_number, await lookups(ctx));
    const a = match.audit;
    const results = await ctx.data.getResults(a.id);
    // Built directly from this audit's own pending rows (each already carries its own element/
    // section/question — see checkpointMeta), not the static template's checkpoint list, which
    // the real adapter's numeric ids don't match (see file header, point 3).
    const rows = results
      .filter((r) => r.status === "pending")
      .map((r) => {
        const meta = checkpointMeta(r);
        return { checkpoint_id: r.checkpoint_id, element: meta.elementName, section: meta.section, checkpoint: meta.question };
      });
    return {
      ...base("pending_checkpoints", ctx),
      kind: "list",
      columns: columns(PENDING_ROW),
      rows,
      total: rows.length,
      openUrl: URLS.checklist(a.id),
      summary: { key: "pending.count", params: { audit_number: a.audit_number, n: rows.length } },
    };
  },
});

// ---------- element_performance ----------

const elementPerformanceInput = z.object({ period: periodArg, depot: depotArg });
const elementPerformance = aqmsTool<typeof elementPerformanceInput>({
  name: "element_performance",
  app: "audit_capa",
  description: "Average score per checklist element and the weakest checkpoints.",
  input: elementPerformanceInput,
  adminOnlyArgs: ["depot"],
  roles: ALL_ROLES,
  fields: fieldsFor(ELEMENT_ROW),
  handler: async (args, ctx): Promise<ToolResult> => {
    const audits = (await scopedAudits(ctx, { period: args.period, depot: args.depot })).filter(isScored);
    const perAudit = await Promise.all(audits.map((a) => ctx.data.getResults(a.id)));
    const ncCount = new Map<string, number>(); // keyed by "element||section||question" (checkpoint_id isn't stable across audits in the real schema)
    const ncMeta = new Map<string, { elementName: string; question: string }>();
    for (const results of perAudit) {
      for (const r of results) {
        if (r.status !== "non_compliance") continue;
        const meta = checkpointMeta(r);
        const key = `${meta.elementName}||${meta.section}||${meta.question}`;
        ncCount.set(key, (ncCount.get(key) ?? 0) + 1);
        ncMeta.set(key, { elementName: meta.elementName, question: meta.question });
      }
    }
    const byElement = new Map<string, number[]>(); // element name -> this audit's pct for that element
    for (const results of perAudit) {
      for (const e of realElementScores(results)) {
        const list = byElement.get(e.element) ?? [];
        list.push(e.pct);
        byElement.set(e.element, list);
      }
    }
    const rows = [...byElement.entries()].map(([elementName, pcts]) => {
      let weakestKey: string | undefined;
      let weakestCount = 0;
      for (const [key, n] of ncCount) {
        if (ncMeta.get(key)?.elementName === elementName && n > weakestCount) {
          weakestKey = key;
          weakestCount = n;
        }
      }
      const weakest = weakestKey ? ncMeta.get(weakestKey) : undefined;
      return {
        element: elementName,
        avg_pct: average(pcts),
        scored_audits: audits.length,
        weakest_checkpoint: weakest ? weakest.question : null,
        weakest_non_compliances: weakestCount,
      };
    });
    const worst = [...rows].sort((x, y) => (x.avg_pct ?? 0) - (y.avg_pct ?? 0))[0];
    return {
      ...base("element_performance", ctx),
      kind: "table",
      columns: columns(ELEMENT_ROW),
      rows,
      total: rows.length,
      openUrl: URLS.list,
      summary: worst
        ? { key: "element.weakest", params: { element: worst.element, pct: worst.avg_pct ?? "–", scored: audits.length } }
        : { key: "empty", params: {} },
    };
  },
});

// ---------- checklist_items ----------
// Unchanged from the original — still reads the static demo template, not real per-audit data (a
// checklist's questions don't vary per audit in practice, but there's no canonical real "template"
// table to read instead; see postgresAuditCapaAdapter.ts's getTemplate() comment). Flagged here as a
// known limitation, not silently assumed correct: if the real checklist ever diverges from this
// static copy, this tool would be the one to go stale first.

const checklistItemsInput = z.object({ element: elementArg });
const checklistItems = aqmsTool<typeof checklistItemsInput>({
  name: "checklist_items",
  app: "audit_capa",
  description: "Show the audit checklist questions, optionally for one element.",
  input: checklistItemsInput,
  roles: ALL_ROLES,
  fields: fieldsFor(CHECKLIST_ROW),
  handler: async (args, ctx) => {
    // The template only: no audit data, so no row scope applies.
    const rows = CHECKPOINTS.filter((c) => !args.element || c.element === args.element).map((c) => ({
      checkpoint_id: c.id,
      element: c.elementName,
      section: c.section,
      question: c.question,
      max_score: c.max_score,
    }));
    return {
      ...base("checklist_items", ctx),
      kind: "list",
      columns: columns(CHECKLIST_ROW),
      rows,
      total: rows.length,
      summary: { key: "checklist.items", params: { n: rows.length } },
    };
  },
});

// ---------- depot_compliance_ranking (admin only) ----------

const rankingInput = z.object({ period: periodArg });
const depotComplianceRanking = aqmsTool<typeof rankingInput>({
  name: "depot_compliance_ranking",
  app: "audit_capa",
  description: "Rank all depots by average compliance, with overdue audits and open CAPAs.",
  input: rankingInput,
  roles: ["admin"],
  fields: { admin: RANKING_ROW },
  handler: async (args, ctx): Promise<ToolResult> => {
    const audits = await scopedAudits(ctx, { period: args.period });
    const depots = await ctx.data.listDepots();
    const unranked = (
      await Promise.all(
        depots.map(async (d) => {
          const mine = audits.filter((a) => a.depot_id === d.id);
          const scored = mine.filter(isScored);
          const capasPerAudit = await Promise.all(mine.map((a) => ctx.data.getCapasForAudit(a.id)));
          const openCapaCount = capasPerAudit.reduce((s, capas) => s + capas.filter((c) => c.status === "open").length, 0);
          return {
            depot: d.name,
            avg_compliance: average(scored.map((a) => a.compliance_pct)),
            scored_audits: scored.length,
            audits: mine.length,
            overdue_audits: mine.filter((a) => isOverdue(a, ctx.today)).length,
            open_capas: openCapaCount,
          };
        }),
      )
    ).filter((r) => r.audits > 0);
    // Highest average first; depots with no scored audits last.
    unranked.sort((x, y) => (y.avg_compliance ?? -1) - (x.avg_compliance ?? -1) || x.depot.localeCompare(y.depot));
    const rows = unranked.map((r, i) => ({ rank: i + 1, ...r }));
    const top = rows[0];
    return {
      ...base("depot_compliance_ranking", ctx),
      kind: "table",
      columns: columns(RANKING_ROW),
      rows,
      total: rows.length,
      openUrl: URLS.list,
      summary:
        !top
          ? { key: "empty", params: {} }
          : top.avg_compliance !== null
            ? { key: "ranking.top", params: { depot: top.depot, pct: top.avg_compliance } }
            : { key: "ranking.none_scored", params: {} },
    };
  },
});

// ---------- list_depots ----------
// Plain master-data lookup (just names) - no audit content, so open to every role, not admin-only
// like depot_compliance_ranking (which reveals cross-depot compliance scores, not just names).

const listDepotsInput = z.object({});
const listDepots = aqmsTool<typeof listDepotsInput>({
  name: "list_depots",
  app: "audit_capa",
  description: "List every depot by name.",
  input: listDepotsInput,
  roles: ALL_ROLES,
  fields: fieldsFor(["depot"]),
  handler: async (_args, ctx) => {
    const depots = await ctx.data.listDepots();
    const rows = depots.map((d) => ({ depot: d.name })).sort((a, b) => a.depot.localeCompare(b.depot));
    return {
      ...base("list_depots", ctx),
      kind: "list",
      columns: columns(["depot"]),
      rows,
      total: rows.length,
      summary: { key: "depots.list", params: { n: rows.length } },
    };
  },
});

// ---------- list_auditors ----------
// Same reasoning as list_depots - just names, no audit content, open to every role.

const listAuditorsInput = z.object({});
const listAuditorsTool = aqmsTool<typeof listAuditorsInput>({
  name: "list_auditors",
  app: "audit_capa",
  description: "List every auditor by name.",
  input: listAuditorsInput,
  roles: ALL_ROLES,
  fields: fieldsFor(["auditor"]),
  handler: async (_args, ctx) => {
    const auditors = await ctx.data.listAuditors();
    const rows = auditors.map((a) => ({ auditor: a.name })).sort((a, b) => a.auditor.localeCompare(b.auditor));
    return {
      ...base("list_auditors", ctx),
      kind: "list",
      columns: columns(["auditor"]),
      rows,
      total: rows.length,
      summary: { key: "auditors.list", params: { n: rows.length } },
    };
  },
});

// ---------- auditor_workload (admin only) ----------
// Parallel to depot_compliance_ranking, but grouped by auditor instead of depot - admin only for
// the same reason: it's a cross-auditor comparison (compliance/CAPA counts), not just names.

const AUDITOR_WORKLOAD_ROW: ColumnKey[] = ["rank", "auditor", "audits", "avg_compliance", "scored_audits", "overdue_audits", "open_capas"];
const auditorWorkloadInput = z.object({ period: periodArg });
const auditorWorkload = aqmsTool<typeof auditorWorkloadInput>({
  name: "auditor_workload",
  app: "audit_capa",
  description: "Rank auditors by number of audits assigned, with their compliance and open CAPAs.",
  input: auditorWorkloadInput,
  roles: ["admin"],
  fields: { admin: AUDITOR_WORKLOAD_ROW },
  handler: async (args, ctx): Promise<ToolResult> => {
    const audits = await scopedAudits(ctx, { period: args.period });
    const auditors = await ctx.data.listAuditors();
    const unranked = (
      await Promise.all(
        auditors.map(async (au) => {
          const mine = audits.filter((a) => a.auditor_id === au.id);
          const scored = mine.filter(isScored);
          const capasPerAudit = await Promise.all(mine.map((a) => ctx.data.getCapasForAudit(a.id)));
          const openCapaCount = capasPerAudit.reduce((s, capas) => s + capas.filter((c) => c.status === "open").length, 0);
          return {
            auditor: au.name,
            audits: mine.length,
            avg_compliance: average(scored.map((a) => a.compliance_pct)),
            scored_audits: scored.length,
            overdue_audits: mine.filter((a) => isOverdue(a, ctx.today)).length,
            open_capas: openCapaCount,
          };
        }),
      )
    ).filter((r) => r.audits > 0);
    unranked.sort((x, y) => y.audits - x.audits || x.auditor.localeCompare(y.auditor));
    const rows = unranked.map((r, i) => ({ rank: i + 1, ...r }));
    const top = rows[0];
    return {
      ...base("auditor_workload", ctx),
      kind: "table",
      columns: columns(AUDITOR_WORKLOAD_ROW),
      rows,
      total: rows.length,
      openUrl: URLS.list,
      summary: top ? { key: "workload.top", params: { auditor: top.auditor, n: top.audits } } : { key: "empty", params: {} },
    };
  },
});

export const auditCapaApp: AppDef = {
  id: "audit_capa",
  tools: [
    auditSummary,
    searchAudits,
    getAuditDetails,
    listFindings,
    openCapas,
    pendingCheckpoints,
    elementPerformance,
    checklistItems,
    depotComplianceRanking,
    listDepots,
    listAuditorsTool,
    auditorWorkload,
  ],
};
