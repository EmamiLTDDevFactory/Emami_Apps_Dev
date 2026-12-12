// The three permission layers (CLAUDE.md §2), all decided here on the server, never by the model:
//   1. Tool visibility  → canUseTool()
//   2. Row scope        → scopeAudits()
//   3. Field visibility → trimFields() (+ FORBIDDEN_KEYS, removed for every role, always)
// Plus capRows() for the 50-row result cap.

import type { AppAccess, AppId, Audit, AqmsRole, FieldRole, ToolDef, ToolResult, User } from "./types";

export const MAX_ROWS = 50;

/** Never returned to any role: phone, licence/registration numbers, addresses. */
export const FORBIDDEN_KEYS: ReadonlySet<string> = new Set([
  "incharge_phone",
  "phone",
  "fssai_licence_no",
  "gstin_no",
  "licence_no",
  "registration_no",
  "address",
]);

export class PolicyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PolicyError";
  }
}

export function aqmsAccess(user: User): Extract<AppAccess, { app: "audit_capa" }> | undefined {
  return user.apps.find((a): a is Extract<AppAccess, { app: "audit_capa" }> => a.app === "audit_capa");
}

/** The user's role in an app; "any" for the portal (every user); undefined = no access. */
export function roleFor(user: User, app: AppId): FieldRole | undefined {
  if (app === "portal") return "any";
  return user.apps.find((a) => a.app === app)?.role;
}

// ---------- Layer 1: tool visibility ----------

export function canUseTool(user: User, tool: Pick<ToolDef, "app" | "roles">): boolean {
  if (tool.roles === "all") return true;
  const role = roleFor(user, tool.app);
  return role !== undefined && role !== "any" && tool.roles.includes(role);
}

/** The key used for this tool's field list: "any" for tools every user gets, else the user's app role. */
export function fieldRoleFor(user: User, tool: Pick<ToolDef, "app" | "roles">): FieldRole | undefined {
  if (tool.roles === "all") return "any";
  return roleFor(user, tool.app);
}

/** Defence in depth inside handlers: throws unless the user has one of `roles` in Audit & CAPA. */
export function requireAqmsRole(user: User, roles: readonly AqmsRole[]): AqmsRole {
  const access = aqmsAccess(user);
  if (!access || !roles.includes(access.role)) throw new PolicyError("tool_not_allowed");
  return access.role;
}

// ---------- Layer 2: row scope ----------

/**
 * Depot users: only their depot. Auditors: only audits where they are the auditor. Admins: all.
 * Deactivated audits: admins only, and only when includeDeactivated is set. No Audit & CAPA access: nothing.
 */
export function scopeAudits<T extends Pick<Audit, "depot_id" | "auditor_id" | "active">>(
  user: User,
  audits: readonly T[],
  opts: { includeDeactivated?: boolean } = {},
): T[] {
  const access = aqmsAccess(user);
  if (!access) return [];
  const showInactive = access.role === "admin" && opts.includeDeactivated === true;
  return audits.filter((a) => {
    if (!a.active && !showInactive) return false;
    switch (access.scope.kind) {
      case "depot":
        return a.depot_id === access.scope.depotId;
      case "auditor":
        return a.auditor_id === access.scope.auditorId;
      case "all":
        return access.role === "admin";
    }
  });
}

// ---------- Layer 3: field visibility ----------

function stripForbidden(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripForbidden);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([k]) => !FORBIDDEN_KEYS.has(k))
        .map(([k, v]) => [k, stripForbidden(v)]),
    );
  }
  return value;
}

/**
 * Keeps only allowed keys. "general.audit_number" keeps one key inside the nested object "general";
 * a plain "elements" keeps that whole value. Forbidden keys are removed at every depth, even if listed.
 */
export function trimFields(obj: Record<string, unknown>, allowed: readonly string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    if (allowed.includes(key)) {
      out[key] = stripForbidden(value);
      continue;
    }
    const nested = allowed.filter((a) => a.startsWith(`${key}.`)).map((a) => a.slice(key.length + 1));
    if (nested.length > 0 && value && typeof value === "object" && !Array.isArray(value)) {
      out[key] = trimFields(value as Record<string, unknown>, nested);
    }
  }
  return out;
}

/** Applies trimFields to every row and to the card, and drops columns the role may not see. */
export function trimResult(result: ToolResult, allowed: readonly string[]): ToolResult {
  const out: ToolResult = { ...result };
  if (result.columns) out.columns = result.columns.filter((c) => allowed.includes(c.key));
  if (result.rows) out.rows = result.rows.map((r) => trimFields(r, allowed));
  if (result.card) out.card = trimFields(result.card, allowed);
  return out;
}

// ---------- Result cap ----------

export function capRows<T>(rows: readonly T[], max = MAX_ROWS): { rows: T[]; total: number; truncated: boolean } {
  return { rows: rows.slice(0, max), total: rows.length, truncated: rows.length > max };
}
