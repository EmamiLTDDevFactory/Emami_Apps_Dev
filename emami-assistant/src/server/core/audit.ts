// Audit log (CLAUDE.md §11): one JSON line per request in logs/audit.jsonl.
// ("audit" here means the request log, not Audit & CAPA audits.)
// Only the listed fields are ever written. Result rows are never logged, only their count.

import { appendFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

export type Decision = "allowed" | "denied" | "invalid" | "no_tool" | "disabled" | "rate_limited" | "cap_reached" | "error";

export type AuditLogEntry = {
  ts: string;
  requestId: string;
  userId: string;
  appRoles: Record<string, string>;
  lang: string;
  currentApp: string | null;
  question: string;
  model: string;
  toolProposed: string | null;
  args: Record<string, unknown> | null;
  decision: Decision;
  rowsReturned: number | null;
  latencyMs: number;
  promptEvalCount: number | null;
  promptEvalMs: number | null;
  outputTokens: number | null;
  tokensPerSec: number | null;
  loadMs: number | null;
  promptCharsTotal: number | null;
  error?: string;
  /** Thinking output, > 120 output tokens, several tool calls (CLAUDE.md §10 rule 0). Omitted when none. */
  flags?: string[];
  /** Why the conversation was (re)started before this question: new, context_changed, idle, size. */
  conversationReset?: string;
  /** Routing (CLAUDE.md §5): the app whose tools were sent, when the user has more than ROUTING_THRESHOLD tools. */
  routedApp?: string;
  /** "chip" = a quick-tap chip in the web UI: fixed tool + arguments, no model call (model "none"). */
  source?: "chip";
};

export const AUDIT_LOG_FIELDS = [
  "ts", "requestId", "userId", "appRoles", "lang", "currentApp", "question", "model", "toolProposed", "args",
  "decision", "rowsReturned", "latencyMs", "promptEvalCount", "promptEvalMs", "outputTokens", "tokensPerSec",
  "loadMs", "promptCharsTotal", "error", "flags", "conversationReset", "routedApp", "source",
] as const satisfies readonly (keyof AuditLogEntry)[];

/** Written only when set. */
export const OPTIONAL_LOG_FIELDS: ReadonlySet<string> = new Set(["error", "flags", "conversationReset", "routedApp", "source"]);

export const DEFAULT_AUDIT_LOG = join(process.cwd(), "logs", "audit.jsonl");
/** Admin events (kill-switch and cap changes), kept apart so they are never counted as questions. */
export const DEFAULT_ADMIN_EVENTS_LOG = join(process.cwd(), "logs", "admin-events.jsonl");

/** A cap value in the change log: tokens, "no_limit", "default" (a user using the default) or "invalid" (an unreadable file). */
export type CapLogValue = number | "no_limit" | "default" | "invalid";

/** userId = the admin who made the change; target = "default" or the user whose cap changed. */
export type AdminEvent =
  | { ts: string; userId: string; event: "kill_switch"; assistantEnabled: boolean }
  | { ts: string; userId: string; event: "limit_change"; target: string; period: "daily" | "weekly"; old: CapLogValue; new: CapLogValue }
  | { ts: string; userId: string; event: "limits_reset"; previous: "valid" | "invalid" };

/** Appends one admin event line (only the fields of its type). */
export function appendAdminEvent(e: AdminEvent, path: string = DEFAULT_ADMIN_EVENTS_LOG): void {
  const line =
    e.event === "kill_switch"
      ? { ts: e.ts, userId: e.userId, event: e.event, assistantEnabled: e.assistantEnabled }
      : e.event === "limit_change"
        ? { ts: e.ts, userId: e.userId, event: e.event, target: e.target, period: e.period, old: e.old, new: e.new }
        : { ts: e.ts, userId: e.userId, event: e.event, previous: e.previous };
  mkdirSync(dirname(path), { recursive: true });
  appendFileSync(path, JSON.stringify(line) + "\n", "utf8");
}

const MAX_QUESTION_CHARS = 1000;
const MAX_ARG_CHARS = 200;

function shorten(s: string, max: number): string {
  return s.length > max ? `${s.slice(0, max)}…` : s;
}

/** Appends one line. Unknown keys (e.g. result rows) are dropped; very long strings are shortened. */
export function appendAudit(entry: AuditLogEntry, path: string = DEFAULT_AUDIT_LOG): void {
  const line: Record<string, unknown> = {};
  for (const key of AUDIT_LOG_FIELDS) {
    if (OPTIONAL_LOG_FIELDS.has(key) && entry[key] === undefined) continue;
    line[key] = entry[key];
  }
  line.question = shorten(String(entry.question ?? ""), MAX_QUESTION_CHARS);
  if (entry.args) {
    line.args = Object.fromEntries(
      Object.entries(entry.args).map(([k, v]) => [k, typeof v === "string" ? shorten(v, MAX_ARG_CHARS) : v]),
    );
  }
  mkdirSync(dirname(path), { recursive: true });
  appendFileSync(path, JSON.stringify(line) + "\n", "utf8");
}
