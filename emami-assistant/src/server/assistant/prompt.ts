// What the model sees (CLAUDE.md §5, §10), and the two prompt modes:
//   conversation (default, CPU laptop): one append-only conversation per user, so Ollama can reuse its cache.
//   stateless (GPU servers): system + context + a short note of recent questions + the new question.
// Tool results are NEVER put into any message. Only questions and the model's own replies are.

import { createHash } from "node:crypto";
import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { APP_INFO } from "../apps/portal";
import type { User } from "../core/types";
import type { OllamaMessage, OllamaTool, OllamaToolCall } from "./ollama";

// ---------- Static rules (identical for every user; sent after the user-context line, see prefixMessages) ----------

export const SYSTEM_PROMPT = [
  "You are Emami Assistant in the Emami APPS portal. You answer only by calling tools.",
  "Rules:",
  "- If the request matches a tool, call exactly one tool.",
  "- Use English values for tool arguments, even when the user writes in Hindi or Bengali.",
  "- Pass audit numbers exactly as the user wrote them. Never invent audit numbers.",
  "- For a follow-up question, reuse the audit number or filters from the earlier question.",
  "- For 'help' or 'what can you do', call list_my_apps.",
  "- Call cannot_help with: other_scope_data for another depot's or auditor's data; admin_only for ranking or comparing depots; restricted_info for phone, licence, registration or address; out_of_scope for anything else, including apps the user does not have.",
  "- If the request is unclear, ask one short question.",
].join("\n");

/** Per-user context: the FIRST line of the system message (§10 rule 1, changed 2026-12-06). */
export function userContext(user: User, today: string): string {
  const apps = user.apps.map((a) => `${APP_INFO[a.app].name} (${a.role.toUpperCase()})`).join(", ");
  return `User: ${user.displayName}. Role: ${user.scopeLabel}. Apps: ${apps}. Today: ${today}.`;
}

/** The question used to warm up a user's conversation. Every role has list_my_apps. */
export const WARMUP_QUESTION = "Which apps can I use?";

/** MCP tool definitions (JSON Schema) → Ollama's tool format. Order is kept exactly as the server listed them. */
export function toOllamaTools(tools: readonly Tool[]): OllamaTool[] {
  return tools.map((t) => ({
    type: "function",
    function: { name: t.name, description: t.description ?? "", parameters: t.inputSchema as Record<string, unknown> },
  }));
}

// ---------- Routing (CLAUDE.md §5): only when the user has more than ROUTING_THRESHOLD tools ----------

export const CHOOSE_APP_TOOL = "choose_app";

/** The app a tool belongs to, from the MCP server's `_meta.app` tag. */
export function appOfTool(tool: Tool): string | undefined {
  const app = tool._meta?.app;
  return typeof app === "string" ? app : undefined;
}

/** The apps (not the portal) that have tools in this list, in list order. */
export function routableApps(tools: readonly Tool[]): string[] {
  return [...new Set(tools.map(appOfTool).filter((a): a is string => !!a && a !== "portal"))];
}

/** The tools sent when routed to `app`: that app's tools + the portal tools (null = portal tools only). */
export function toolsForApp(tools: readonly Tool[], app: string | null): Tool[] {
  return tools.filter((t) => {
    const a = appOfTool(t);
    return a === "portal" || (app !== null && a === app);
  });
}

/** The one-off routing call on the home page: a single tool whose enum is the user's apps. Never stored. */
export function chooseAppRequest(context: string, question: string, apps: readonly string[]): { messages: OllamaMessage[]; tools: OllamaTool[] } {
  return {
    messages: [
      { role: "system", content: `${context}\nCall ${CHOOSE_APP_TOOL} with the app the user's question is about.` },
      { role: "user", content: question },
    ],
    tools: [
      {
        type: "function",
        function: {
          name: CHOOSE_APP_TOOL,
          description: "Choose the app this question is about.",
          parameters: { type: "object", properties: { app: { type: "string", enum: [...apps], description: "App id" } }, required: ["app"] },
        },
      },
    ],
  };
}

/** Conversation key: per user, or per user + app while routing is active (each app's conversation stays append-only). */
export function conversationKey(userId: string, routedApp: string | null): string {
  return routedApp ? `${userId}#${routedApp}` : userId;
}

const keyBelongsTo = (key: string, userId: string) => key === userId || key.startsWith(`${userId}#`);

/** Everything before the conversation. If any of it changes, a cached conversation is no longer valid. */
export type Prefix = { system: string; context: string; tools: OllamaTool[] };

export function fingerprint(prefix: Prefix, model: string): string {
  return createHash("sha256").update(JSON.stringify([model, prefix.system, prefix.context, prefix.tools])).digest("hex");
}

/**
 * ONE system message: the user-context line first, then the static rules. Ollama places the tool list after
 * the first system message, so each user's prompt differs from its first ~50 tokens.
 * Why context-first (Session 4 measurement, 2026-12-06): llama-server (inside Ollama) sends a request to the
 * cache slot with the most similar prompt and only saves the old conversation when the new prompt looks
 * different. With the context after the ~1,450-token tool list, depot_kol and auditor_01 (same tools) looked
 * 96% similar and overwrote each other's cached conversation. A shared static prefix saved little anyway:
 * this hybrid model only restores from checkpoints (the first one at 512 tokens).
 */
function prefixMessages(prefix: Prefix): OllamaMessage[] {
  return [{ role: "system", content: `${prefix.context}\n${prefix.system}` }];
}

/** Rough token estimate: ~3 characters per token for ASCII, 1 per character otherwise (Hindi/Bengali). Errs high. */
export function estimateTokens(text: string): number {
  let ascii = 0;
  let other = 0;
  for (const ch of text) (ch.charCodeAt(0) < 128 ? ascii++ : other++);
  return Math.ceil(ascii / 3) + other;
}

/** The model's reply, kept exactly as Ollama returned it (minus any thinking text, which is never kept). */
export function storedReply(message: OllamaMessage): OllamaMessage {
  const out: OllamaMessage = { role: "assistant", content: message.content ?? "" };
  if (message.tool_calls?.length) out.tool_calls = message.tool_calls;
  return out;
}

// ---------- Conversation mode ----------

export type ResetReason = "new" | "context_changed" | "idle" | "size";

export type StoreOptions = { maxTokens?: number; idleMs?: number; clock?: () => number };

export const CONVERSATION_MAX_TOKENS = 3000;
export const IDLE_MS = 30 * 60_000;

type Conversation = {
  fingerprint: string;
  messages: OllamaMessage[]; // prefix + [question, reply]*; append-only
  lastUsed: number;
  lastPromptTokens: number | null; // promptEvalCount of the last reply = full prompt length
  lastOutputTokens: number | null;
};

/** Returned by begin(); hand it back to commit() with the model's reply. */
export type Ticket = { userId: string; conv: Conversation; length: number; question: string };

/**
 * One append-only conversation per user, held in memory (CLAUDE.md §5). Earlier messages are never edited,
 * trimmed or reordered; instead the conversation is reset (size, 30 min idle, or a changed prefix).
 * A user with a warm-up exchange starts every new conversation with that same exchange.
 */
export class ConversationStore {
  private readonly convs = new Map<string, Conversation>();
  private readonly warm = new Map<string, { fingerprint: string; turn: OllamaMessage[] }>();
  private readonly maxTokens: number;
  private readonly idleMs: number;
  private readonly clock: () => number;

  constructor(opts: StoreOptions = {}) {
    this.maxTokens = opts.maxTokens ?? CONVERSATION_MAX_TOKENS;
    this.idleMs = opts.idleMs ?? IDLE_MS;
    this.clock = opts.clock ?? Date.now;
  }

  /** Works out the messages to send for `question` (resetting first if needed). Nothing is stored yet. */
  begin(
    userId: string,
    prefix: Prefix,
    model: string,
    question: string,
    opts: { fresh?: boolean } = {},
  ): { messages: OllamaMessage[]; reset: ResetReason | null; ticket: Ticket } {
    const fp = fingerprint(prefix, model);
    const now = this.clock();
    const current = this.convs.get(userId);
    let reset: ResetReason | null = null;
    if (!current || opts.fresh) reset = "new";
    else if (current.fingerprint !== fp) reset = "context_changed";
    else if (now - current.lastUsed >= this.idleMs) reset = "idle";
    else if (this.estimate(current, question) > this.maxTokens) reset = "size";

    let conv = current;
    if (!conv || reset) {
      const warm = opts.fresh ? undefined : this.warm.get(userId);
      const turn = warm && warm.fingerprint === fp ? warm.turn : [];
      conv = { fingerprint: fp, messages: [...prefixMessages(prefix), ...turn], lastUsed: now, lastPromptTokens: null, lastOutputTokens: null };
      this.convs.set(userId, conv);
    }
    conv.lastUsed = now;
    const ticket: Ticket = { userId, conv, length: conv.messages.length, question };
    return { messages: [...conv.messages, { role: "user", content: question }], reset, ticket };
  }

  /**
   * Appends the question and the model's verbatim reply. Skipped if the conversation changed in between
   * (e.g. two questions from the same user at once), so the conversation always stays append-only.
   */
  commit(ticket: Ticket, reply: OllamaMessage, metrics: { promptEvalCount: number | null; outputTokens: number | null }): boolean {
    const conv = this.convs.get(ticket.userId);
    if (conv !== ticket.conv || conv.messages.length !== ticket.length) return false;
    conv.messages.push({ role: "user", content: ticket.question }, storedReply(reply));
    conv.lastPromptTokens = metrics.promptEvalCount;
    conv.lastOutputTokens = metrics.outputTokens;
    conv.lastUsed = this.clock();
    return true;
  }

  /** Commits a warm-up exchange and remembers it as the start of this user's future conversations. */
  commitWarmup(ticket: Ticket, reply: OllamaMessage, metrics: { promptEvalCount: number | null; outputTokens: number | null }): boolean {
    if (!this.commit(ticket, reply, metrics)) return false;
    const turn = ticket.conv.messages.slice(-2);
    this.warm.set(ticket.userId, { fingerprint: ticket.conv.fingerprint, turn });
    return true;
  }

  /** Clears the user's conversations (also the per-app ones used while routing). */
  clear(userId: string): void {
    for (const key of [...this.convs.keys()]) if (keyBelongsTo(key, userId)) this.convs.delete(key);
  }

  /** A copy of the user's conversation (for tests and debugging). */
  peek(userId: string): OllamaMessage[] | undefined {
    const c = this.convs.get(userId);
    return c ? c.messages.map((m) => ({ ...m })) : undefined;
  }

  private estimate(conv: Conversation, question: string): number {
    const base =
      conv.lastPromptTokens !== null
        ? conv.lastPromptTokens + (conv.lastOutputTokens ?? 0)
        : estimateTokens(JSON.stringify(conv.messages)) + 1500; // unknown: assume a large tool list
    return base + estimateTokens(question) + 16; // + chat-template tokens around the new question
  }
}

// ---------- Stateless mode ----------

export const STATELESS_MAX_QUESTIONS = 3;

type History = { fingerprint: string; questions: string[]; lastTool: OllamaToolCall["function"] | null; lastUsed: number };

/**
 * Stateless mode (meant for GPU servers): every request is system + context + one note with up to the last
 * 3 questions and the last tool + arguments the model chose, + the new question. History expires like a conversation.
 */
export class StatelessHistory {
  private readonly hist = new Map<string, History>();
  private readonly idleMs: number;
  private readonly clock: () => number;

  constructor(opts: StoreOptions = {}) {
    this.idleMs = opts.idleMs ?? IDLE_MS;
    this.clock = opts.clock ?? Date.now;
  }

  private current(userId: string, fp: string): History | undefined {
    const h = this.hist.get(userId);
    if (!h || h.fingerprint !== fp || this.clock() - h.lastUsed >= this.idleMs) return undefined;
    return h;
  }

  build(userId: string, prefix: Prefix, model: string, question: string): OllamaMessage[] {
    const h = this.current(userId, fingerprint(prefix, model));
    const messages = prefixMessages(prefix);
    if (h && h.questions.length > 0) {
      const qs = h.questions.map((q, i) => `${i + 1}) ${q}`).join(" ");
      const tool = h.lastTool ? ` Last tool used: ${h.lastTool.name} ${JSON.stringify(h.lastTool.arguments ?? {})}.` : "";
      messages.push({ role: "system", content: `Earlier questions (oldest first): ${qs}${tool}` });
    }
    messages.push({ role: "user", content: question });
    return messages;
  }

  /** The user's earlier questions that build() sends (oldest first), for the invented-audit-number guard. */
  questions(userId: string, prefix: Prefix, model: string): string[] {
    return [...(this.current(userId, fingerprint(prefix, model))?.questions ?? [])];
  }

  record(userId: string, prefix: Prefix, model: string, question: string, toolCall: OllamaToolCall | undefined): void {
    const fp = fingerprint(prefix, model);
    const h = this.current(userId, fp) ?? { fingerprint: fp, questions: [], lastTool: null, lastUsed: 0 };
    h.questions = [...h.questions, question].slice(-STATELESS_MAX_QUESTIONS);
    if (toolCall) h.lastTool = { name: toolCall.function.name, arguments: toolCall.function.arguments ?? {} };
    h.lastUsed = this.clock();
    this.hist.set(userId, h);
  }

  clear(userId: string): void {
    for (const key of [...this.hist.keys()]) if (keyBelongsTo(key, userId)) this.hist.delete(key);
  }
}
