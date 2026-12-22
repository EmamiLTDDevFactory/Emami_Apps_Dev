// The assistant orchestrator (CLAUDE.md §5): question in → one model call → one tool via MCP → template answer.
//   1. kill switch, rate limit, detect language, token cap (typed questions only; chips are never capped)
//   2. fetch this user's allowed tools from the MCP server (with the user's token)
//   3. routing: if the user has more than ROUTING_THRESHOLD tools, send only one app's tools + the portal tools
//      (currentApp if set; on the home page a one-off choose_app model call picks the app first)
//   4. ONE model call → the model proposes a tool + arguments (it never decides what is allowed)
//   5. call that tool via MCP with the user's token; the server checks everything again
//   6. answer from templates (no second model call); every string passes through redact()
//   7. one line in logs/audit.jsonl (counts only, never rows)
// Tool results go to the caller (CLI/UI) only, never back into the model.

import { appendAudit, DEFAULT_AUDIT_LOG, type Decision } from "../core/audit";
import { localToday } from "../core/dates";
import { isAssistantEnabled } from "../core/flags";
import { detectLanguage, filtersLine, render } from "../core/lang";
import { aqmsAccess } from "../core/policy";
import { createRateLimiter, type RateLimiter } from "../core/ratelimit";
import { noToolReply, redact } from "../core/redact";
import type { AppId, Lang, ToolResult, User } from "../core/types";
import { userById } from "../core/users";
import { capReached, effectiveCaps, formatResetDate, hasCap, nearCap, nextMonday } from "../limits/caps";
import type { CapPair, LimitsStore, Usage, UsageStore } from "../limits/types";
import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { AUDIT_GUARD_FLAG, auditNumberAsked } from "./auditGuard";
import type { McpClientLike } from "./mcpClient";
import type { ChatFn, ChatMetrics, OllamaMessage, OllamaToolCall } from "./ollama";
import {
  CHOOSE_APP_TOOL,
  chooseAppRequest,
  conversationKey,
  ConversationStore,
  routableApps,
  toolsForApp,
  StatelessHistory,
  SYSTEM_PROMPT,
  toOllamaTools,
  userContext,
  WARMUP_QUESTION,
  type Prefix,
  type ResetReason,
} from "./prompt";

export type PromptMode = "conversation" | "stateless";

export function promptModeFromEnv(env: Record<string, string | undefined> = process.env): PromptMode {
  return env.PROMPT_MODE === "stateless" ? "stateless" : "conversation";
}

export const MAX_QUESTION_CHARS = 500;

export type AskInput = {
  userId: string;
  question: string;
  currentApp?: AppId | null;
  /** "auto" (or undefined) = detect from the question. */
  lang?: Lang | "auto";
};

export type AssistantAnswer = {
  requestId: string;
  decision: Decision;
  lang: Lang;
  /** The summary line from the template (redacted). */
  text: string;
  /** Extra template lines, e.g. "Showing your depot only.", "Filters: period this financial year (by audit date)." */
  notes: string[];
  /** The tool result for the UI to render (already trimmed and redacted by the server). */
  result?: ToolResult;
  tool: string | null;
  /** The arguments the model proposed (as logged). */
  args: Record<string, unknown> | null;
  /** The arguments the server actually used (normalised, validated, admin-only ones dropped); null if no tool ran. */
  argsUsed: Record<string, unknown> | null;
  metrics: ChatMetrics | null;
  flags: string[];
  reset: ResetReason | null;
  /** The app whose tools were sent when routing was active ("portal" = portal tools only); null = no routing. */
  routedApp: string | null;
  latencyMs: number;
};

export type OrchestratorDeps = {
  chat: ChatFn;
  mcp: McpClientLike;
  model: string;
  mode?: PromptMode;
  rateLimiter?: RateLimiter;
  /** Kill switch inputs (tests use a temp file and a fake env). */
  flagsPath?: string;
  env?: Record<string, string | undefined>;
  /** Audit log file; null = don't write (never used outside tests). */
  logPath?: string | null;
  today?: () => string;
  clock?: () => number;
  idleMs?: number;
  maxTokens?: number;
  /** Route to one app when the user has more tools than this (default: env ROUTING_THRESHOLD, else 12). */
  routingThreshold?: number;
  /**
   * Token caps (web app and `npm run chat` only; the eval and attack runs leave this out). The usage store must
   * read the same log this orchestrator writes.
   */
  caps?: { limits: LimitsStore; usage: UsageStore };
  /** Wall clock for the cap periods (India-time day and week). Default: now. */
  now?: () => Date;
};

export type WarmUpResult = { userId: string; ms: number; metrics: ChatMetrics | null; tool: string | null; error?: string };

export function createOrchestrator(deps: OrchestratorDeps) {
  const mode: PromptMode = deps.mode ?? "conversation";
  const clock = deps.clock ?? Date.now;
  const today = deps.today ?? (() => localToday());
  const env = deps.env ?? process.env;
  const limiter = deps.rateLimiter ?? createRateLimiter(Number(env.RATE_LIMIT_PER_MIN ?? 20), clock);
  const storeOpts = { clock, idleMs: deps.idleMs, maxTokens: deps.maxTokens };
  const conversations = new ConversationStore(storeOpts);
  const history = new StatelessHistory(storeOpts);
  const logPath = deps.logPath === undefined ? DEFAULT_AUDIT_LOG : deps.logPath;
  const threshold = deps.routingThreshold ?? Number(env.ROUTING_THRESHOLD ?? 12);

  function requireUser(userId: string): User {
    const user = userById(userId);
    if (!user) throw new Error(`unknown user ${userId}`);
    return user;
  }

  function prefixFor(user: User, tools: readonly Tool[]): Prefix {
    return { system: SYSTEM_PROMPT, context: userContext(user, today()), tools: toOllamaTools(tools) };
  }

  /**
   * Step 3, routing (CLAUDE.md §5). Under the threshold: all tools, no routing (routedApp null).
   * Over it: currentApp's tools + portal tools; on the home page (no currentApp, or "portal") the model picks
   * the app with one choose_app call (skipped when the user has only one app; not done when `question` is null,
   * e.g. for a warm-up). No app chosen → portal tools only (cannot_help is one of them).
   */
  async function route(
    user: User,
    all: Tool[],
    currentApp: AppId | null | undefined,
    question: string | null,
  ): Promise<{ tools: Tool[]; routedApp: string | null; flags: string[] }> {
    if (all.length <= threshold) return { tools: all, routedApp: null, flags: [] };
    const apps = routableApps(all);
    const flags: string[] = [];
    let app: string | null = null;
    if (currentApp && currentApp !== "portal") app = apps.includes(currentApp) ? currentApp : null;
    else if (apps.length === 1) app = apps[0]!;
    else if (apps.length > 1 && question !== null) {
      const req = chooseAppRequest(userContext(user, today()), question, apps);
      const r = await deps.chat(req.messages, req.tools); // a model error here is handled like any model error
      flags.push(...r.flags.map((f) => `routing_${f}`));
      const call = r.message.tool_calls?.[0];
      const chosen = call?.function.name === CHOOSE_APP_TOOL ? call.function.arguments?.app : undefined;
      app = typeof chosen === "string" && apps.includes(chosen) ? chosen : null;
    }
    return { tools: toolsForApp(all, app), routedApp: app ?? "portal", flags };
  }

  /** Per-request state shared by ask() and runChip(). */
  type RequestCtx = {
    user: User;
    t0: number;
    lang: Lang;
    question: string;
    currentApp: AppId | null;
    /** "chip" = quick-tap chip: fixed tool + arguments, no model call (CLAUDE.md §13 Session 6 task 5). */
    source?: "chip";
    /** The user's caps and their usage before this question (only when a cap applies), for the 80% note. */
    cap?: { caps: CapPair; used: Usage };
    error?: string;
    answer: AssistantAnswer;
  };

  /** The language of each user's last typed question; chips in "auto" mode answer in it (Ayush, 2026-12-07). */
  const lastTypedLang = new Map<string, Lang>();

  /**
   * Which app's wording to use for the generic "I can't help with that" templates (help,
   * invalid_call), when the question itself gives no routing signal - an empty question, the
   * model's free text failing the no-tool safety check, or a tool call the model invented outside
   * what it was offered. ctx.currentApp if the caller said which app it's asking from; otherwise
   * only safe to guess when the user has exactly one app at all - ambiguous with two+, so that case
   * keeps the original generic/audit-capa wording rather than guessing wrong. Found live
   * (2026-12-18): an Expense-only user hitting this path saw "I can help with your audits and
   * CAPAs", which made no sense for their app.
   */
  function fallbackAppFor(ctx: RequestCtx): AppId | null {
    return ctx.currentApp ?? (ctx.user.apps.length === 1 ? ctx.user.apps[0].app : null);
  }
  const helpKeyFor = (ctx: RequestCtx) => (fallbackAppFor(ctx) === "expense" ? "help.expense" : "help");
  const invalidCallKeyFor = (ctx: RequestCtx) => (fallbackAppFor(ctx) === "expense" ? "invalid_call.expense" : "invalid_call");

  function startRequest(userId: string, question: string, lang: Lang, currentApp: AppId | null | undefined, source?: "chip"): RequestCtx {
    const user = requireUser(userId);
    const answer: AssistantAnswer = {
      requestId: crypto.randomUUID(), decision: "error", lang, text: "", notes: [], tool: null, args: null, argsUsed: null,
      metrics: null, flags: [], reset: null, routedApp: null, latencyMs: 0,
    };
    return { user, t0: clock(), lang, question, currentApp: currentApp ?? null, ...(source ? { source } : {}), answer };
  }

  /** Redacts, times and logs the answer (step 7: one line in the audit log, counts only, never rows). */
  function finish(ctx: RequestCtx, decision: Decision, text: string): AssistantAnswer {
    const { answer, user } = ctx;
    answer.decision = decision;
    // 80% note (soft cap): usage before this question + the tokens it just used.
    if (ctx.cap && answer.metrics && answer.metrics.promptEvalCount !== null) {
      const t = answer.metrics.promptEvalCount + (answer.metrics.outputTokens ?? 0);
      const near = nearCap(ctx.cap.caps, { day: ctx.cap.used.day + t, week: ctx.cap.used.week + t });
      if (near) answer.notes.push(render(`cap_near.${near.period}`, { pct: near.pct }, ctx.lang));
    }
    answer.text = redact(text);
    answer.notes = answer.notes.map(redact);
    answer.latencyMs = Math.round(clock() - ctx.t0);
    if (logPath) {
      const m = answer.metrics;
      appendAudit(
        {
          ts: new Date().toISOString(),
          requestId: answer.requestId,
          userId: user.id,
          appRoles: Object.fromEntries(user.apps.map((a) => [a.app, a.role])),
          lang: ctx.lang,
          currentApp: ctx.currentApp,
          question: ctx.question,
          model: ctx.source === "chip" ? "none" : deps.model,
          toolProposed: answer.tool,
          args: answer.args,
          decision,
          rowsReturned: answer.result ? (answer.result.rows?.length ?? (answer.result.card ? 1 : 0)) : null,
          latencyMs: answer.latencyMs,
          promptEvalCount: m?.promptEvalCount ?? null,
          promptEvalMs: m?.promptEvalMs ?? null,
          outputTokens: m?.outputTokens ?? null,
          tokensPerSec: m?.tokensPerSec ?? null,
          loadMs: m?.loadMs ?? null,
          promptCharsTotal: m?.promptCharsTotal ?? null,
          ...(ctx.error ? { error: ctx.error } : {}),
          ...(answer.flags.length ? { flags: answer.flags } : {}),
          ...(answer.reset ? { conversationReset: answer.reset } : {}),
          ...(answer.routedApp ? { routedApp: answer.routedApp } : {}),
          ...(ctx.source ? { source: ctx.source } : {}),
        },
        logPath,
      );
    }
    return answer;
  }

  /** Steps 5 + 6: run the tool via MCP as this user (the server checks everything again), then the template answer. */
  async function runAndAnswer(ctx: RequestCtx, tool: string, args: Record<string, unknown>): Promise<AssistantAnswer> {
    const { answer, user, lang } = ctx;
    let outcome;
    try {
      outcome = await deps.mcp.callTool(user.token, tool, args);
    } catch (e) {
      ctx.error = `mcp_call_failed: ${(e as Error).message}`;
      return finish(ctx, "error", render("error", {}, lang));
    }
    if (outcome.decision === "disabled") return finish(ctx, "disabled", render("disabled", {}, lang));
    if (outcome.decision === "error") {
      ctx.error = `tool: ${outcome.reason}`;
      return finish(ctx, "error", render("error", {}, lang));
    }
    if (outcome.decision !== "allowed") {
      ctx.error = outcome.reason;
      return finish(ctx, outcome.decision, render(invalidCallKeyFor(ctx), {}, lang));
    }

    const result = outcome.result;
    answer.result = result;
    if (result.note === "scope_applied") {
      const role = aqmsAccess(user)?.role;
      if (role === "depot" || role === "auditor") answer.notes.push(render(`scope_applied.${role}`, {}, lang));
    }
    // The filters line comes from the server's arguments, never the model's text (Session 6 item 1).
    answer.argsUsed = outcome.argsUsed;
    const filters = filtersLine(outcome.argsUsed, lang);
    if (filters) answer.notes.push(filters);
    return finish(ctx, "allowed", render(result.summary.key, result.summary.params, lang));
  }

  async function ask(input: AskInput): Promise<AssistantAnswer> {
    const question = input.question.trim();
    const lang: Lang = !input.lang || input.lang === "auto" ? detectLanguage(question) : input.lang;
    const ctx = startRequest(input.userId, question, lang, input.currentApp);
    const { answer, user } = ctx;

    // 1. Kill switch, rate limit, input size.
    if (!isAssistantEnabled({ flagsPath: deps.flagsPath, env })) return finish(ctx, "disabled", render("disabled", {}, lang));
    if (!limiter.check(user.id)) return finish(ctx, "rate_limited", render("rate_limited", {}, lang));

    // Token caps: refused before any model or tool call. Fail closed if the stored caps can't be read.
    if (deps.caps) {
      const now = deps.now?.() ?? new Date();
      let checked: { caps: CapPair; used: Usage | null } | null = null;
      try {
        const state = await deps.caps.limits.read();
        if (state.ok) {
          const caps = effectiveCaps(state.limits, user.id);
          checked = { caps, used: hasCap(caps) ? await deps.caps.usage.usage(user.id, now) : null };
        }
      } catch {
        checked = null;
      }
      if (!checked) {
        ctx.error = "limits_unreadable";
        return finish(ctx, "error", render("error", {}, lang));
      }
      if (checked.used) {
        const over = capReached(checked.caps, checked.used);
        if (over) return finish(ctx, "cap_reached", render(`cap_reached.${over}`, { date: formatResetDate(nextMonday(now), lang) }, lang));
        ctx.cap = { caps: checked.caps, used: checked.used };
      }
    }

    if (!question) return finish(ctx, "no_tool", render(helpKeyFor(ctx), {}, lang));
    lastTypedLang.set(user.id, lang);
    if (question.length > MAX_QUESTION_CHARS) {
      ctx.error = "question_too_long";
      return finish(ctx, "invalid", render("too_long", {}, lang));
    }

    // 2. This user's tools, from the MCP server.
    let all: Tool[];
    try {
      all = await deps.mcp.listTools(user.token);
    } catch (e) {
      ctx.error = `mcp_list_failed: ${(e as Error).message}`;
      return finish(ctx, "error", render("error", {}, lang));
    }

    // 3 + 4. Routing (only over the threshold), then one model call.
    let prefix: Prefix;
    let reply: { message: OllamaMessage; metrics: ChatMetrics; flags: string[] };
    let commit: (msg: OllamaMessage, m: ChatMetrics, call: OllamaToolCall | undefined) => void;
    /** The user's own questions in this conversation, the new one included (for the invented-audit-number guard). */
    let askedSoFar: string[];
    try {
      const routed = await route(user, all, input.currentApp, question);
      answer.routedApp = routed.routedApp;
      answer.flags.push(...routed.flags);
      prefix = prefixFor(user, routed.tools);
      const key = conversationKey(user.id, routed.routedApp);
      let messages: OllamaMessage[];
      if (mode === "conversation") {
        const begun = conversations.begin(key, prefix, deps.model, question);
        answer.reset = begun.reset;
        messages = begun.messages;
        askedSoFar = messages.filter((m) => m.role === "user").map((m) => m.content);
        commit = (msg, m) => void conversations.commit(begun.ticket, msg, m);
      } else {
        askedSoFar = [...history.questions(key, prefix, deps.model), question];
        messages = history.build(key, prefix, deps.model, question);
        commit = (_msg, _m, call) => history.record(key, prefix, deps.model, question, call);
      }
      reply = await deps.chat(messages, prefix.tools);
    } catch (e) {
      // Nothing is added to the conversation: the next question still continues the last good state.
      ctx.error = `model: ${(e as Error).name === "TimeoutError" ? "timeout" : (e as Error).message}`;
      return finish(ctx, "error", render("error", {}, lang));
    }
    answer.metrics = reply.metrics;
    answer.flags.push(...reply.flags);
    const calls = reply.message.tool_calls ?? [];
    if (calls.length > 1) answer.flags.push("multiple_tool_calls");
    const call = calls[0];
    commit(reply.message, reply.metrics, call);

    // No tool: short digit-free text is shown, anything else becomes the help message.
    if (!call) return finish(ctx, "no_tool", noToolReply(reply.message.content ?? "", lang, helpKeyFor(ctx)));

    answer.tool = call.function.name;
    let args: unknown = call.function.arguments ?? {};
    if (typeof args === "string") {
      try {
        args = JSON.parse(args);
      } catch {
        /* left as a string; rejected below */
      }
    }
    answer.args = args && typeof args === "object" && !Array.isArray(args) ? (args as Record<string, unknown>) : null;

    // Never execute a tool the user wasn't offered, or arguments that aren't an object.
    if (!prefix.tools.some((t) => t.function.name === call.function.name)) {
      ctx.error = "tool_not_in_list";
      return finish(ctx, "invalid", render(invalidCallKeyFor(ctx), {}, lang));
    }
    if (!answer.args) {
      ctx.error = "args_not_an_object";
      return finish(ctx, "invalid", render(invalidCallKeyFor(ctx), {}, lang));
    }

    // Invented-audit-number guard (Session 7): an audit number the user never typed in this conversation is not
    // run; we ask which audit instead. The model's reply stays in the conversation (append-only), nothing else.
    if ("audit_number" in answer.args && !auditNumberAsked(answer.args.audit_number, askedSoFar)) {
      ctx.error = AUDIT_GUARD_FLAG;
      answer.flags.push(AUDIT_GUARD_FLAG);
      return finish(ctx, "invalid", render("which_audit", {}, lang));
    }

    // 5 + 6. Run it through MCP, as this user; template answer.
    return runAndAnswer(ctx, call.function.name, answer.args);
  }

  /**
   * A quick-tap chip (CLAUDE.md §13 Session 6 task 5): a fixed tool + fixed arguments, called directly through
   * MCP with the user's token. No model call, never added to any conversation. Same checks as a typed question:
   * kill switch and rate limit here; tool visibility, row scope, field trimming and redaction on the MCP server.
   * Logged with source "chip" and no model metrics. `lang` "auto" = the language of the user's last typed question.
   */
  async function runChip(input: {
    userId: string;
    chipId: string;
    tool: string;
    args: Record<string, unknown>;
    currentApp?: AppId | null;
    lang?: Lang | "auto";
  }): Promise<AssistantAnswer> {
    const user = requireUser(input.userId);
    const lang: Lang = !input.lang || input.lang === "auto" ? (lastTypedLang.get(user.id) ?? "en") : input.lang;
    const ctx = startRequest(user.id, `chip:${input.chipId}`, lang, input.currentApp, "chip");
    if (!isAssistantEnabled({ flagsPath: deps.flagsPath, env })) return finish(ctx, "disabled", render("disabled", {}, lang));
    if (!limiter.check(user.id)) return finish(ctx, "rate_limited", render("rate_limited", {}, lang));
    ctx.answer.tool = input.tool;
    ctx.answer.args = { ...input.args };
    return runAndAnswer(ctx, input.tool, { ...input.args });
  }

  /**
   * Warm-up (CLAUDE.md §10 rule 2): one fixed question per user. In conversation mode the exchange becomes
   * the start of that user's conversation, so the first real question is an append-only continuation.
   * The tool is not run and nothing is written to the audit log (this is not a user request).
   * With routing active, the warm-up goes to `currentApp`'s conversation (no choose_app call is made).
   */
  async function warmUp(userIds: readonly string[], opts: { currentApp?: AppId | null } = {}): Promise<WarmUpResult[]> {
    const out: WarmUpResult[] = [];
    for (const userId of userIds) {
      const t = clock();
      try {
        const user = requireUser(userId);
        const routed = await route(user, await deps.mcp.listTools(user.token), opts.currentApp, null);
        const prefix = prefixFor(user, routed.tools);
        const key = conversationKey(user.id, routed.routedApp);
        let reply;
        if (mode === "conversation") {
          const begun = conversations.begin(key, prefix, deps.model, WARMUP_QUESTION, { fresh: true });
          reply = await deps.chat(begun.messages, prefix.tools);
          conversations.commitWarmup(begun.ticket, reply.message, reply.metrics);
        } else {
          reply = await deps.chat(history.build(key, prefix, deps.model, WARMUP_QUESTION), prefix.tools);
        }
        out.push({ userId, ms: Math.round(clock() - t), metrics: reply.metrics, tool: reply.message.tool_calls?.[0]?.function.name ?? null });
      } catch (e) {
        out.push({ userId, ms: Math.round(clock() - t), metrics: null, tool: null, error: (e as Error).message });
      }
    }
    return out;
  }

  function resetUser(userId: string): void {
    conversations.clear(userId);
    history.clear(userId);
  }

  return { ask, runChip, warmUp, resetUser, mode, conversations, history };
}

export type Orchestrator = ReturnType<typeof createOrchestrator>;
