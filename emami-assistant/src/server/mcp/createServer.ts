// Builds the MCP server for ONE request and ONE user (CLAUDE.md §5: per-request server, stateless).
// It lists only the tools this user may use (layer 1) and runs every call through runTool(), which is the
// single place where arguments are checked, scope is applied and fields are trimmed.
//
// Why the low-level SDK `Server` and not `McpServer` (decision 2026-12-06, CLAUDE.md §5):
// McpServer validates arguments against its own zod schema BEFORE our code runs. That would reject alias
// values ("खुले" → open) before normaliseArgs() can convert them, and silently strip admin-only arguments
// (so the "Showing your depot only." note could never appear). With the low-level Server, runTool() stays
// the only argument check, and we control the exact JSON Schema we advertise (compact and byte-stable).

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { CallToolRequestSchema, ListToolsRequestSchema, type CallToolResult, type Tool } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { isAssistantEnabled } from "../core/flags";
import { fieldRoleFor } from "../core/policy";
import { inputFor, runTool, toolsForUser, type RunOutcome } from "../core/registry";
import type { AnyToolDef, User } from "../core/types";
import type { AqmsAdapter } from "../data/adapter";

export type McpDeps = {
  data: AqmsAdapter;
  /** YYYY-MM-DD used for overdue and periods. */
  today: () => string;
  /** ISO timestamp, becomes ToolResult.asOf. */
  now: () => string;
  /** Kill switch inputs (tests point these at a temp file / fake env). */
  flagsPath?: string;
  env?: Record<string, string | undefined>;
  /** One line per tool call (console by default). Never receives result rows. */
  log?: (line: Record<string, unknown>) => void;
};

/** What a tools/call returns in `structuredContent` (and as JSON text in `content`). */
export type McpCallOutcome =
  | RunOutcome
  | { decision: "disabled"; reason: "assistant_disabled" }
  | { decision: "error"; reason: "internal_error" };

type JsonSchema = { type?: unknown; enum?: unknown; description?: unknown; properties?: Record<string, JsonSchema>; required?: unknown };

/**
 * A compact, deterministic JSON Schema for the model: per parameter only type, enum and description, plus
 * `required`. Length/range limits are left out to keep the prompt small; the server still enforces them.
 */
export function compactSchema(tool: AnyToolDef, user: User): Tool["inputSchema"] {
  const full = z.toJSONSchema(inputFor(tool, fieldRoleFor(user, tool)), { io: "input" }) as JsonSchema;
  const properties: Record<string, Record<string, unknown>> = {};
  for (const [name, p] of Object.entries(full.properties ?? {})) {
    const out: Record<string, unknown> = { type: p.type };
    if (p.enum !== undefined) out.enum = p.enum;
    if (p.description !== undefined) out.description = p.description;
    properties[name] = out;
  }
  const schema: Tool["inputSchema"] = { type: "object", properties };
  if (Array.isArray(full.required) && full.required.length > 0) schema.required = full.required as string[];
  return schema;
}

/**
 * The tool list a user sees over MCP, in the stable order from toolsForUser() (CLAUDE.md §10 rule 1).
 * `_meta.app` tells the orchestrator which app a tool belongs to (for routing, §5); it never reaches the model.
 */
export function mcpToolsFor(user: User): Tool[] {
  return toolsForUser(user).map((t) => ({
    name: t.name,
    description: t.description,
    inputSchema: compactSchema(t, user),
    _meta: { app: t.app },
  }));
}

function rowsOf(outcome: McpCallOutcome): number | null {
  if (outcome.decision !== "allowed") return null;
  return outcome.result.rows?.length ?? (outcome.result.card ? 1 : 0);
}

const consoleLog = (line: Record<string, unknown>) => console.log(`[mcp] ${JSON.stringify(line)}`);

export function createServer(user: User, deps: McpDeps): Server {
  const server = new Server({ name: "emami-assistant", version: "0.1.0" }, { capabilities: { tools: {} } });
  const log = deps.log ?? consoleLog;

  server.setRequestHandler(ListToolsRequestSchema, () => ({ tools: mcpToolsFor(user) }));

  server.setRequestHandler(CallToolRequestSchema, async (request): Promise<CallToolResult> => {
    const { name, arguments: args } = request.params;
    let outcome: McpCallOutcome;
    let error: string | undefined;
    // Kill switch, checked on every call (fails closed; see flags.ts).
    if (!isAssistantEnabled({ flagsPath: deps.flagsPath, env: deps.env })) {
      outcome = { decision: "disabled", reason: "assistant_disabled" };
    } else {
      try {
        // runTool handles unknown tools (invalid) and tools this user may not use (denied) itself.
        outcome = await runTool(user, name, args ?? {}, {
          today: deps.today(),
          now: deps.now(),
          requestId: crypto.randomUUID(),
          data: deps.data,
        });
      } catch (e) {
        // e.g. a data file missing, or a handler's own policy re-check failing. No details go to the client.
        outcome = { decision: "error", reason: "internal_error" };
        error = (e as Error).message;
      }
    }
    log({ ts: deps.now(), userId: user.id, tool: name, decision: outcome.decision, rows: rowsOf(outcome), ...(error ? { error } : {}) });
    return {
      content: [{ type: "text", text: JSON.stringify(outcome) }],
      structuredContent: outcome as unknown as Record<string, unknown>,
      isError: outcome.decision !== "allowed",
    };
  });

  return server;
}
