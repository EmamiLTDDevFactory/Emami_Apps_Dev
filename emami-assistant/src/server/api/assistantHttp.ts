// Standalone HTTP wrapper around the orchestrator, for the real Audit & CAPA app to call - kept as
// its own separate process/codebase on purpose (ASSISTANT_PORT), so the real app only ever needs a
// thin authenticated proxy route, never any of this engine's own code. Internal use only: binds to
// 127.0.0.1, so it's unreachable except from another process on the same box (the real app's
// backend, over localhost).
//
// POST /ask { email, question } -> { text, notes, decision, tool }
// GET  /health -> { ok: true }
//
// Run: npx tsx src/server/api/assistantHttp.ts   (ASSISTANT_PORT, PGHOST/..., OLLAMA_URL/MODEL in env)

import express from "express";
import { localToday } from "../core/dates";
import { registerRealUser } from "../core/users";
import { PostgresAuditCapaAdapter } from "../data/postgresAuditCapaAdapter";
import { realUserByEmail } from "../data/pgUsers";
import { createMcpApp, listen } from "../mcp/http";
import { createMcpClient } from "../assistant/mcpClient";
import { configFromEnv, createOllamaChat } from "../assistant/ollama";
import { createOrchestrator } from "../assistant/orchestrator";

async function main() {
  const mcpApp = createMcpApp({
    data: new PostgresAuditCapaAdapter(),
    today: () => localToday(),
    now: () => new Date().toISOString(),
  });
  const { port: mcpPort } = await listen(mcpApp, 0);

  const cfg = configFromEnv();
  const orchestrator = createOrchestrator({
    chat: createOllamaChat(cfg),
    mcp: createMcpClient(`http://127.0.0.1:${mcpPort}/mcp`),
    model: cfg.model,
  });

  const app = express();
  app.use(express.json({ limit: "10kb" }));

  app.get("/health", (_req, res) => res.json({ ok: true }));

  const VALID_LANGS = new Set(["en", "hi", "bn", "auto"]);

  app.post("/ask", async (req, res) => {
    const email = String(req.body?.email || "").trim();
    const question = String(req.body?.question || "").trim();
    const rawLang = String(req.body?.lang || "auto").trim().toLowerCase();
    const lang = (VALID_LANGS.has(rawLang) ? rawLang : "auto") as "en" | "hi" | "bn" | "auto";
    if (!email || !question) return res.status(400).json({ message: "email and question are required" });

    // Re-resolved every call, not cached indefinitely - a role/depot change in Postgres should take
    // effect on the next question, not need a service restart.
    let user;
    try {
      user = await realUserByEmail(email);
    } catch (e) {
      console.error("[assistant-http] user lookup failed:", (e as Error).message);
      return res.status(502).json({ message: "Could not check access right now." });
    }
    if (!user) return res.status(403).json({ message: "No Audit & CAPA access for this account." });
    registerRealUser(user);

    try {
      const answer = await orchestrator.ask({ userId: user.id, question, lang });
      res.json({ text: answer.text, notes: answer.notes, decision: answer.decision, tool: answer.tool });
    } catch (e) {
      console.error("[assistant-http] ask failed:", (e as Error).message);
      res.status(502).json({ message: "Assistant is unavailable right now." });
    }
  });

  const port = Number(process.env.ASSISTANT_PORT ?? 3055);
  app.listen(port, "127.0.0.1", () => {
    console.log(`Assistant HTTP service on http://127.0.0.1:${port} (model ${cfg.model} @ ${cfg.url}, MCP on ${mcpPort})`);
  });
}

main().catch((e) => {
  console.error("Fatal:", (e as Error).message);
  process.exit(1);
});
