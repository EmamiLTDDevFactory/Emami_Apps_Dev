// Shared types for the whole server: users and roles, tools and tool results, and the AQMS records.
// Plain data shapes only; no logic lives here.

import type { z } from "zod";
import type { AqmsAdapter } from "../data/adapter";

// ---------- Users, roles, apps ----------

export type AppId = "portal" | "audit_capa" | "timesheet" | "expense";
/** An app a user can open from the portal ("portal" itself is not one). */
export type PortalAppId = Exclude<AppId, "portal">;

export type AqmsRole = "depot" | "auditor" | "admin";
/** Roles are per app (like Manage Access). TimeSheet uses the plain "user" role. */
export type Role = AqmsRole | "user";

export type Lang = "en" | "hi" | "bn";
export type LocalizedText = { en: string; hi: string; bn: string };

/** Which audits an Audit & CAPA user may see (row scope, CLAUDE.md §2). */
export type AqmsScope =
  | { kind: "depot"; depotId: string }
  | { kind: "auditor"; auditorId: string }
  | { kind: "all" };

export type AppAccess =
  | { app: "audit_capa"; role: AqmsRole; scope: AqmsScope }
  | { app: "timesheet"; role: "user" }
  /** Non-CTC Expense (CLAUDE.md-style note): loginId is the 8-digit SAP PERNR, already resolved
   * server-side from SAP's own LoginSet (same as the real Expense app's hubAuth.js) - every
   * expense tool handler scopes its SAP reads by this, never by anything the model or the request
   * sends. isAdmin is carried here only for a future admin-only tool; nothing uses it yet. */
  | { app: "expense"; role: "user"; loginId: string; isAdmin: boolean };

export type User = {
  id: string;
  token: string;
  displayName: string;
  /** e.g. "Depot user, Kolkata Depot" (goes into the model's per-user context message). */
  scopeLabel: string;
  apps: AppAccess[];
};

// ---------- Tools ----------

/** Everything a tool handler may use. `data` is the swappable data adapter (fake JSON now; Stage B: real). */
export type ToolContext = {
  user: User;
  today: string; // YYYY-MM-DD, used for overdue and periods
  now: string; // ISO timestamp, becomes ToolResult.asOf
  requestId: string;
  data: AqmsAdapter;
};

/** Field-visibility key: a per-app role, or "any" for tools every user gets (portal tools, cannot_help). */
export type FieldRole = Role | "any";

export type ToolResult = {
  app: AppId;
  tool: string;
  asOf: string;
  kind: "table" | "audit_card" | "list" | "counts";
  columns?: { key: string; label: LocalizedText }[];
  rows?: Record<string, unknown>[];
  card?: Record<string, unknown>; // for audit_card: elements[], counts, signatures, general info
  total: number;
  truncated: boolean;
  openUrl?: string; // e.g. /apps/audit-capa/annexure1/<id> or /apps/audit-capa/audits
  summary: { key: string; params: Record<string, string | number> };
  note?: "no_access" | "not_found_or_no_access" | "empty" | "multiple_matches" | "scope_applied";
};

export type ToolDef<S extends z.ZodType = z.ZodType> = {
  name: string;
  app: AppId;
  /** Short and clear, written for a small model (≤ 25 words). */
  description: string;
  input: S;
  /** "all" = every user (portal tools and cannot_help). */
  roles: Role[] | "all";
  /** Arguments only admins may use. Non-admin schemas omit them; if sent anyway they are dropped ("scope_applied"). */
  adminOnlyArgs?: readonly string[];
  /**
   * Field visibility per role: the keys a role may receive in rows and in the card.
   * Nested card keys use a dot, e.g. "general.audit_number". Everything else is removed.
   */
  fields: Partial<Record<FieldRole, readonly string[]>>;
  handler: (args: z.infer<S>, ctx: ToolContext) => Promise<ToolResult> | ToolResult;
};

/** A tool of any input type, for lists of tools. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyToolDef = ToolDef<any>;

/** One app's tools, as an app file exports them; registry.ts validates them with defineApp(). */
export type AppDef = { id: AppId; tools: AnyToolDef[] };

// ---------- AQMS (Audit & CAPA) records ----------

export type ElementId = "building_premises" | "safety" | "general_hygiene";
export type AuditStatus = "open" | "in_progress" | "capa_open" | "completed" | "closed";
export type AuditType = "onsite" | "desktop";
export type CheckpointStatus = "pending" | "compliance" | "non_compliance";
export type Rating = 0 | 1 | 2 | 3;
export type CapaStatus = "open" | "closed";

export type TemplateCheckpoint = { id: string; question: string; max_score: number };
export type TemplateSection = { name: string; checkpoints: TemplateCheckpoint[] };
export type TemplateElement = { id: ElementId; name: string; sections: TemplateSection[] };
export type ChecklistTemplate = {
  name: string;
  max_per_checkpoint: number;
  rating_options: { value: Rating; label: string }[];
  elements: TemplateElement[];
};

export type Depot = {
  id: string;
  name: string;
  city: string;
  address: string; // never returned by the assistant
  incharge_name: string;
  incharge_phone: string; // never returned by the assistant
  fssai_licence_no: string; // never returned by the assistant
  gstin_no: string; // never returned by the assistant
  fssai_valid_till: string; // YYYY-MM-DD; may be shown
};

export type Auditor = { id: string; name: string };

export type Audit = {
  id: string;
  audit_number: string; // AUD/{DO|DD}/{YY}/{MM}/{seq4}
  audit_type: AuditType;
  depot_id: string;
  auditor_id: string;
  creation_date: string;
  audit_date: string;
  due_date: string;
  /**
   * Was a closed literal union ("Yearly Audit" | "Follow-up Audit" | "Surprise Audit") in the
   * original fake-data design. Loosened to string (2026-12-09): verified the real audit_capa
   * schema has no equivalent column at all (audit_category is always "Depot", not a purpose) —
   * so a real adapter can only return "", and forcing one of the three fake values would mean
   * inventing data that was never actually recorded. Always "" from the real adapter.
   */
  purpose: string;
  status: AuditStatus;
  active: boolean;
  layout_displayed: boolean | null; // null until the audit is conducted
  auditor_signed: boolean;
  incharge_signed: boolean;
  compliance_pct: number;
};

export type ResultRow = {
  audit_id: string;
  checkpoint_id: string;
  rating: Rating | null;
  actual_score: number | null;
  status: CheckpointStatus;
  observation: string | null;
  action_plan: string | null;
  responsibility: string | null;
  target_date: string | null;
  finding_no: string | null;
  capa_status: CapaStatus | null;
  /**
   * Added for the real Postgres adapter (2026-12-09): the real schema's checklist items carry
   * their own element/section/question text directly (no separate, cross-referenceable template
   * table exists) — and the real numeric checkpoint ids (1, 2, 3…) don't match the fake adapter's
   * lettered template ids (B01, B02…) anyway, so a shared static lookup can't safely bridge them.
   * Optional and fake-adapter-compatible: undefined here means "look it up in the static template"
   * (the old behavior); the real adapter always sets these directly from its own data.
   */
  element_name?: string;
  section?: string;
  question?: string;
  max_score?: number;
};

export type AqmsData = {
  asOf: string;
  depots: Depot[];
  auditors: Auditor[];
  audits: Audit[];
  results: ResultRow[];
};
