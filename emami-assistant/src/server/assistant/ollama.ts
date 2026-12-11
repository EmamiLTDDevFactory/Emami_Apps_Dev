// Ollama client (CLAUDE.md §10): native POST /api/chat with fetch, no SDK. Localhost only.
// Also: model load/unload helpers, and usage metrics taken from Ollama's own response fields (§11).

import http from "node:http";

export type OllamaToolCall = { function: { name: string; arguments: Record<string, unknown> } };

export type OllamaMessage = {
  role: "system" | "user" | "assistant";
  content: string;
  tool_calls?: OllamaToolCall[];
};

export type OllamaTool = {
  type: "function";
  function: { name: string; description: string; parameters: Record<string, unknown> };
};

export type ChatMetrics = {
  /** In this Ollama version: the FULL prompt length, cached tokens included (§10 rule 5). */
  promptEvalCount: number | null;
  /** Cache use shows up here (e.g. ~1 s cached vs 20–40 s reprocessed). */
  promptEvalMs: number | null;
  outputTokens: number | null;
  tokensPerSec: number | null;
  loadMs: number | null;
  totalMs: number | null;
  /** Our own measure: characters in all messages + tool definitions sent. */
  promptCharsTotal: number;
};

export type ChatReply = {
  message: OllamaMessage & { thinking?: string };
  metrics: ChatMetrics;
  /** Thinking output or > 120 output tokens (§10 rule 0). Empty = fine. */
  flags: string[];
};

/** A model call. The orchestrator takes one of these, so tests can pass a fake model. */
export type ChatFn = (messages: OllamaMessage[], tools: OllamaTool[]) => Promise<ChatReply>;

export const MAX_OUTPUT_TOKENS = 120; // §10 rule 0: more than this is flagged
/** Hard cap on generated tokens (decision 2026-12-06): stops a runaway reply costing minutes on CPU. */
export const NUM_PREDICT = 200;
export const NUM_CTX = 4096;
/** Default for MODEL_KEEP_ALIVE: unload the model after 30 idle minutes (laptop: frees ~3.4 GB of RAM). */
export const DEFAULT_KEEP_ALIVE = "30m";

/** What Ollama accepts as keep_alive: a number of seconds (negative = keep loaded) or a duration like "30m". */
export type KeepAlive = string | number;

const GO_DURATION = /^-?(?:\d+(?:\.\d+)?(?:ns|us|µs|ms|s|m|h))+$/;

/**
 * MODEL_KEEP_ALIVE → the keep_alive sent with every chat and model load (it overrides the server's
 * OLLAMA_KEEP_ALIVE). Not set or blank → "30m". A whole number → seconds, sent as a JSON number ("-1" → -1 =
 * keep the model loaded; Ollama rejects the string "-1", it has no unit). A duration ("30m", "1h30m", "-1m") →
 * sent as is. Anything else throws, naming the value (checked by next.config.ts at `next start` too).
 */
export function parseKeepAlive(value: string | undefined): KeepAlive {
  if (value === undefined || value.trim() === "") return DEFAULT_KEEP_ALIVE;
  const v = value.trim();
  if (/^-?\d+$/.test(v)) return Number(v);
  if (GO_DURATION.test(v)) return v;
  throw new Error(`MODEL_KEEP_ALIVE: "${value}" is not a duration (e.g. 30m, 1h) or a whole number of seconds (-1 = keep loaded)`);
}

/** keepAlive left out (tests, older callers) = DEFAULT_KEEP_ALIVE. */
export type OllamaConfig = { url: string; model: string; timeoutMs: number; keepAlive?: KeepAlive };

export function configFromEnv(env: Record<string, string | undefined> = process.env): OllamaConfig {
  return {
    url: env.OLLAMA_URL ?? "http://localhost:11434",
    model: env.MODEL ?? "qwen3.5:4b",
    timeoutMs: Number(env.MODEL_TIMEOUT_MS ?? 180000),
    keepAlive: parseKeepAlive(env.MODEL_KEEP_ALIVE),
  };
}

type RawResponse = {
  message?: { role?: string; content?: string; thinking?: string; tool_calls?: OllamaToolCall[] };
  prompt_eval_count?: number;
  prompt_eval_duration?: number;
  eval_count?: number;
  eval_duration?: number;
  load_duration?: number;
  total_duration?: number;
};

const nsToMs = (ns: number | undefined) => (ns === undefined ? null : Math.round(ns / 1e6));

export function metricsFrom(raw: RawResponse, promptCharsTotal: number): ChatMetrics {
  const out = raw.eval_count ?? null;
  return {
    promptEvalCount: raw.prompt_eval_count ?? null,
    promptEvalMs: nsToMs(raw.prompt_eval_duration),
    outputTokens: out,
    tokensPerSec: out !== null && raw.eval_duration ? Math.round((out / (raw.eval_duration / 1e9)) * 10) / 10 : null,
    loadMs: nsToMs(raw.load_duration),
    totalMs: nsToMs(raw.total_duration),
    promptCharsTotal,
  };
}

export function thinkingFlags(message: { content?: string; thinking?: string }, outputTokens: number | null): string[] {
  const flags: string[] = [];
  if (message.thinking?.trim()) flags.push("thinking_field");
  if (message.content?.includes("<think>")) flags.push("think_tag");
  if (outputTokens !== null && outputTokens > MAX_OUTPUT_TOKENS) flags.push(`over_${MAX_OUTPUT_TOKENS}_tokens`);
  return flags;
}

async function post(url: string, body: unknown, timeoutMs: number): Promise<Response> {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
}

/** Records whether Ollama rejected `think` (CLAUDE.md §10: retry once without it, note it in PROGRESS.md). */
export const thinkSupport = { rejected: false };

export function createOllamaChat(cfg: OllamaConfig = configFromEnv()): ChatFn {
  return async (messages, tools) => {
    const body: Record<string, unknown> = {
      model: cfg.model,
      messages,
      tools,
      stream: false,
      think: false,
      keep_alive: cfg.keepAlive ?? DEFAULT_KEEP_ALIVE,
      options: { temperature: 0, num_ctx: NUM_CTX, num_predict: NUM_PREDICT },
    };
    if (thinkSupport.rejected) delete body.think;
    const promptChars = JSON.stringify(messages).length + JSON.stringify(tools).length;

    let res = await post(`${cfg.url}/api/chat`, body, cfg.timeoutMs);
    if (!res.ok && "think" in body) {
      const text = await res.text();
      if (!/think/i.test(text)) throw new Error(`Ollama ${res.status}: ${text.slice(0, 200)}`);
      thinkSupport.rejected = true;
      delete body.think;
      res = await post(`${cfg.url}/api/chat`, body, cfg.timeoutMs);
    }
    if (!res.ok) throw new Error(`Ollama ${res.status}: ${(await res.text()).slice(0, 200)}`);

    const raw = (await res.json()) as RawResponse;
    const m = raw.message ?? {};
    const message: ChatReply["message"] = { role: "assistant", content: m.content ?? "" };
    if (m.tool_calls?.length) message.tool_calls = m.tool_calls;
    if (m.thinking) message.thinking = m.thinking;
    const metrics = metricsFrom(raw, promptChars);
    return { message, metrics, flags: thinkingFlags(m, metrics.outputTokens) };
  };
}

// ---------- Model load / unload ----------

/** Loads the model (empty generate). Uses node:http: fetch gives up waiting for headers after 300 s. */
export function ensureLoaded(cfg: OllamaConfig = configFromEnv(), timeoutMs = 1_200_000): Promise<number> {
  const t0 = performance.now();
  const body = JSON.stringify({ model: cfg.model, keep_alive: cfg.keepAlive ?? DEFAULT_KEEP_ALIVE });
  return new Promise((resolve, reject) => {
    const req = http.request(
      `${cfg.url}/api/generate`,
      { method: "POST", headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) } },
      (res) => {
        let text = "";
        res.on("data", (c: Buffer) => (text += c.toString()));
        res.on("end", () =>
          res.statusCode === 200 ? resolve(performance.now() - t0) : reject(new Error(`Model load failed ${res.statusCode}: ${text}`)),
        );
      },
    );
    req.setTimeout(timeoutMs, () => req.destroy(new Error(`Model load timed out after ${timeoutMs / 1000} s`)));
    req.on("error", reject);
    req.end(body);
  });
}

export type LoadedModel = { name: string; size: number; context_length?: number };

export async function loadedModels(cfg: OllamaConfig = configFromEnv()): Promise<LoadedModel[]> {
  const res = await fetch(`${cfg.url}/api/ps`, { signal: AbortSignal.timeout(10_000) });
  return ((await res.json()) as { models?: LoadedModel[] }).models ?? [];
}

export async function unload(model: string, cfg: OllamaConfig = configFromEnv()): Promise<void> {
  await post(`${cfg.url}/api/generate`, { model, keep_alive: 0 }, 60_000);
}

/** Never keep two models loaded (CLAUDE.md §10 rule 2): unloads every model except the configured one. */
export async function unloadOthers(cfg: OllamaConfig = configFromEnv()): Promise<string[]> {
  const others = (await loadedModels(cfg)).map((m) => m.name).filter((n) => n !== cfg.model);
  for (const name of others) await unload(name, cfg);
  return others;
}
