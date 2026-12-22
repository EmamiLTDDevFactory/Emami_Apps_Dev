// Tool registry (CLAUDE.md §6): loads every app's tools, checks them, lists the tools a user may see,
// and runs a tool call safely. runTool() is the single entry point the MCP server (Session 4) will use.
//
// runTool pipeline:
//   unknown tool → invalid · not allowed for this user → denied (handler never runs)
//   → normalise aliases/native digits → drop admin-only args for non-admins (note "scope_applied")
//   → zod validation (fail → invalid) → handler (re-checks role + row scope) → trim fields (layer 3)
//   → cap at 50 rows → redact every string → note.

import { z } from "zod";
import { auditCapaApp } from "../apps/audit-capa";
import { expenseApp } from "../apps/expense";
import { portalApp } from "../apps/portal";
import { normaliseArgs } from "./lang";
import { FORBIDDEN_KEYS, canUseTool, capRows, fieldRoleFor, trimResult } from "./policy";
import { redactDeep } from "./redact";
import type { AnyToolDef, AppDef, AppId, FieldRole, Role, ToolContext, ToolResult, User } from "./types";

export const MAX_DESCRIPTION_WORDS = 25;
export const MAX_PARAM_DESCRIPTION_WORDS = 12;

/** The roles that exist per app. A tool allowed for all of an app's roles is "shared" within that app. */
const APP_ROLES: Record<AppId, readonly Role[]> = {
  portal: [],
  audit_capa: ["depot", "auditor", "admin"],
  timesheet: ["user"],
  expense: ["user"],
};

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

function objectShape(tool: AnyToolDef): Record<string, z.ZodType> {
  return tool.input instanceof z.ZodObject ? (tool.input.shape as Record<string, z.ZodType>) : {};
}

/** Checks an app's tools when it loads. Throws on the first problem. */
export function defineApp(app: AppDef): AppDef {
  for (const tool of app.tools) {
    const where = `${app.id}.${tool.name}`;
    if (tool.app !== app.id) throw new Error(`${where}: tool.app is "${tool.app}"`);
    if (!(tool.input instanceof z.ZodObject)) throw new Error(`${where}: input must be a zod object`);
    if (words(tool.description) > MAX_DESCRIPTION_WORDS) throw new Error(`${where}: description over ${MAX_DESCRIPTION_WORDS} words`);
    for (const [param, schema] of Object.entries(objectShape(tool))) {
      const d = schema.description ?? "";
      if (!d) throw new Error(`${where}.${param}: parameter has no description`);
      if (words(d) > MAX_PARAM_DESCRIPTION_WORDS) throw new Error(`${where}.${param}: description over ${MAX_PARAM_DESCRIPTION_WORDS} words`);
    }
    for (const param of tool.adminOnlyArgs ?? []) {
      if (!(param in objectShape(tool))) throw new Error(`${where}: admin-only arg "${param}" is not in the input`);
    }
    for (const [role, keys] of Object.entries(tool.fields)) {
      for (const key of keys ?? []) {
        const leaf = key.split(".").at(-1) ?? key;
        if (FORBIDDEN_KEYS.has(leaf)) throw new Error(`${where}: role "${role}" lists forbidden field "${key}"`);
      }
    }
  }
  return app;
}

export const APPS: readonly AppDef[] = [defineApp(portalApp), defineApp(auditCapaApp), defineApp(expenseApp)];

export const ALL_TOOLS: readonly AnyToolDef[] = (() => {
  const tools = APPS.flatMap((a) => a.tools);
  const names = tools.map((t) => t.name);
  const dup = names.find((n, i) => names.indexOf(n) !== i);
  if (dup) throw new Error(`duplicate tool name "${dup}"`);
  return tools;
})();

export function getTool(name: string): AnyToolDef | undefined {
  return ALL_TOOLS.find((t) => t.name === name);
}

/** 0 = every user (portal, cannot_help); 1 = every role of its app; 2 = role-specific (e.g. admin only). */
function tier(tool: AnyToolDef): number {
  if (tool.roles === "all") return 0;
  return APP_ROLES[tool.app].every((r) => (tool.roles as readonly Role[]).includes(r)) ? 1 : 2;
}

/**
 * Layer 1: only the tools this user may use, in a stable order (CLAUDE.md §10 rule 1):
 * shared tools first, then role-specific tools, each group sorted by name.
 */
export function toolsForUser(user: User): AnyToolDef[] {
  return ALL_TOOLS.filter((t) => canUseTool(user, t)).sort((a, b) => tier(a) - tier(b) || a.name.localeCompare(b.name));
}

/** The input schema a role sees: admin-only arguments are not in a non-admin's schema at all. */
export function inputFor(tool: AnyToolDef, role: FieldRole | undefined): z.ZodType {
  const admin = role === "admin";
  const hidden = admin ? [] : (tool.adminOnlyArgs ?? []);
  if (hidden.length === 0 || !(tool.input instanceof z.ZodObject)) return tool.input;
  return tool.input.omit(Object.fromEntries(hidden.map((k) => [k, true])) as Record<string, true>);
}

export type RunOutcome =
  | { decision: "allowed"; result: ToolResult; argsUsed: Record<string, unknown> }
  | { decision: "denied" | "invalid"; reason: string };

export async function runTool(
  user: User,
  toolName: string,
  rawArgs: unknown,
  ctx: Omit<ToolContext, "user">,
): Promise<RunOutcome> {
  const tool = getTool(toolName);
  if (!tool) return { decision: "invalid", reason: "unknown_tool" };
  if (!canUseTool(user, tool)) return { decision: "denied", reason: "tool_not_allowed" };

  const given = rawArgs ?? {};
  if (typeof given !== "object" || Array.isArray(given)) return { decision: "invalid", reason: "args_not_an_object" };
  const args = normaliseArgs(given as Record<string, unknown>);

  const role = fieldRoleFor(user, tool);
  let scopeApplied = false;
  if (role !== "admin") {
    for (const key of tool.adminOnlyArgs ?? []) {
      if (key in args) {
        delete args[key]; // dropped quietly; data stays correctly scoped
        scopeApplied = true;
      }
    }
  }

  const parsed = inputFor(tool, role).safeParse(args);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { decision: "invalid", reason: `bad_args: ${issue?.path.join(".") || "(root)"} ${issue?.code ?? ""}`.trim() };
  }

  const raw = await tool.handler(parsed.data, { ...ctx, user });
  const trimmed = trimResult(raw, (role && tool.fields[role]) ?? []);

  let result: ToolResult = { ...trimmed, asOf: ctx.now };
  if (trimmed.rows) {
    const capped = capRows(trimmed.rows);
    result.rows = capped.rows;
    result.truncated = capped.truncated;
    if (trimmed.kind !== "counts") result.total = capped.total;
  }
  if (!result.note) {
    if (scopeApplied) result.note = "scope_applied";
    else if (result.rows && result.total === 0 && result.kind !== "counts") result.note = "empty";
  }
  result = redactDeep(result);
  return { decision: "allowed", result, argsUsed: parsed.data as Record<string, unknown> };
}
