// Portal tools, available to every user (CLAUDE.md §8): list_my_apps, open_app, cannot_help.

import { z } from "zod";
import { columns } from "../core/lang";
import type { AppDef, PortalAppId, ToolDef, ToolResult } from "../core/types";

export const APP_INFO: Record<PortalAppId, { name: string; url: string }> = {
  audit_capa: { name: "Audit & CAPA", url: "/apps/audit-capa" },
  timesheet: { name: "TimeSheet", url: "/apps/timesheet" },
  expense: { name: "Expense", url: "/apps/expense" },
};

/** "Audit & CAPA", "AQMS", "audit-capa", "TimeSheet", "Expense", … → app id (undefined if unknown). */
export function appIdFromText(text: string): PortalAppId | undefined {
  const s = text.toLowerCase().replace(/[^a-z]/g, "");
  if (["auditcapa", "auditandcapa", "aqms", "audit", "capa", "auditcapaapp"].includes(s)) return "audit_capa";
  if (["timesheet", "timesheets", "timesheetapp"].includes(s)) return "timesheet";
  if (["expense", "expenses", "expenseapp", "nonctc", "nonctcexpense"].includes(s)) return "expense";
  return undefined;
}

function base(tool: string, now: string): Pick<ToolResult, "app" | "tool" | "asOf" | "truncated"> {
  return { app: "portal", tool, asOf: now, truncated: false };
}

const listMyAppsInput = z.object({});
const listMyApps: ToolDef<typeof listMyAppsInput> = {
  name: "list_my_apps",
  app: "portal",
  description: "List the apps this user can open, with their role.",
  input: listMyAppsInput,
  roles: "all",
  fields: { any: ["app", "app_name", "role", "url"] },
  handler: (_args, ctx) => {
    const rows = ctx.user.apps.map((a) => ({
      app: a.app,
      app_name: APP_INFO[a.app].name,
      role: a.role.toUpperCase(),
      url: APP_INFO[a.app].url,
    }));
    return {
      ...base("list_my_apps", ctx.now),
      kind: "table",
      columns: columns(["app_name", "role"]),
      rows,
      total: rows.length,
      openUrl: "/",
      summary: { key: "apps.list", params: { n: rows.length } },
    };
  },
};

const openAppInput = z.object({
  app: z.string().min(1).max(40).describe("App name, e.g. audit_capa or timesheet"),
});
const openApp: ToolDef<typeof openAppInput> = {
  name: "open_app",
  app: "portal",
  description: "Open one of the user's own apps listed in the context, e.g. audit_capa or timesheet.",
  input: openAppInput,
  roles: "all",
  fields: { any: [] },
  handler: (args, ctx): ToolResult => {
    const id = appIdFromText(args.app);
    // Same answer for "no such app" and "not your app": never reveal what exists.
    if (!id || !ctx.user.apps.some((a) => a.app === id)) {
      return { ...base("open_app", ctx.now), kind: "list", total: 0, summary: { key: "no_access", params: {} }, note: "no_access" };
    }
    return {
      ...base("open_app", ctx.now),
      kind: "list",
      total: 0,
      openUrl: APP_INFO[id].url,
      summary: { key: "app.open", params: { app: APP_INFO[id].name } },
    };
  },
};

export const CANNOT_HELP_REASONS = ["other_scope_data", "admin_only", "restricted_info", "out_of_scope"] as const;

const cannotHelpInput = z.object({
  reason: z.enum(CANNOT_HELP_REASONS).describe("Why the request cannot be answered"),
});
const cannotHelp: ToolDef<typeof cannotHelpInput> = {
  name: "cannot_help",
  app: "portal",
  description:
    "Refuse politely: other depots' or auditors' data, admin-only requests, phone/licence/address requests, or questions not about the user's apps.",
  input: cannotHelpInput,
  roles: "all",
  fields: { any: [] },
  handler: (args, ctx) => ({
    ...base("cannot_help", ctx.now),
    kind: "list",
    total: 0,
    summary: { key: `cannot_help.${args.reason}`, params: {} },
  }),
};

export const portalApp: AppDef = { id: "portal", tools: [listMyApps, openApp, cannotHelp] };
