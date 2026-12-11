// Real-data smoke-test CLI for the Audit & CAPA assistant (Postgres + real Ollama, in one process):
//   npx tsx src/cli/chat.ts <email> ["optional one-off question"]
//
// With a question: asks it once, prints the answer, exits. Without one: an interactive loop (type
// questions, Ctrl+C or "exit" to quit) so a real conversation can be tried turn by turn.
//
// What this wires together, all real, nothing fake or mocked:
//   - the real Postgres adapter (PostgresAuditCapaAdapter) - read-only, same as already verified
//   - the real user for the given email (pgUsers.ts), registered into core/users.ts's lookup
//   - an in-process MCP server (createMcpApp), on an ephemeral localhost port - not the demo
//     fake-data defaultDeps() in mcp/http.ts, that file is untouched
//   - the real Ollama chat client (ollama.ts), against whatever OLLAMA_URL/MODEL say
//
// Audit logging is off by default here (logPath: null) - this is ad-hoc dev testing, not a real
// user session; pass --log to also write logs/audit.jsonl like a real deployment would.

import { createInterface } from "node:readline/promises";
import { localToday } from "../server/core/dates";
import { registerRealUser } from "../server/core/users";
import { PostgresAuditCapaAdapter } from "../server/data/postgresAuditCapaAdapter";
import { realUserByEmail } from "../server/data/pgUsers";
import { createMcpApp, listen } from "../server/mcp/http";
import { createMcpClient } from "../server/assistant/mcpClient";
import { configFromEnv, createOllamaChat } from "../server/assistant/ollama";
import { createOrchestrator } from "../server/assistant/orchestrator";

async function main() {
  const args = process.argv.slice(2).filter((a) => a !== "--log");
  const withLog = process.argv.includes("--log");
  const [email, ...rest] = args;
  if (!email) {
    console.error("Usage: npx tsx src/cli/chat.ts <email> [\"question\"] [--log]");
    process.exit(1);
  }
  const oneOffQuestion = rest.join(" ").trim() || null;

  const user = await realUserByEmail(email);
  if (!user) {
    console.error(`No active Audit & CAPA user found for "${email}" (not in audit_capa.users, inactive, or their role grants no access).`);
    process.exit(1);
  }
  registerRealUser(user);
  console.log(`User: ${user.displayName} — ${user.scopeLabel}`);

  const mcpApp = createMcpApp({
    data: new PostgresAuditCapaAdapter(),
    today: () => localToday(),
    now: () => new Date().toISOString(),
  });
  const { server: mcpServer, port } = await listen(mcpApp, 0);
  console.log(`MCP server (real Postgres data) on http://127.0.0.1:${port}/mcp`);

  const cfg = configFromEnv();
  console.log(`Model: ${cfg.model} @ ${cfg.url}`);

  const orchestrator = createOrchestrator({
    chat: createOllamaChat(cfg),
    mcp: createMcpClient(`http://127.0.0.1:${port}/mcp`),
    model: cfg.model,
    logPath: withLog ? undefined : null,
  });

  async function ask(question: string) {
    const t0 = Date.now();
    const answer = await orchestrator.ask({ userId: user!.id, question });
    const ms = Date.now() - t0;
    console.log(`\n${answer.text}`);
    for (const note of answer.notes) console.log(`  (${note})`);
    console.log(`  [${answer.decision}${answer.tool ? `, tool=${answer.tool}` : ""}, ${ms}ms]`);
    if (answer.decision === "error") console.log(`  error detail not shown to the model/user - check logs if --log was used`);
  }

  try {
    if (oneOffQuestion) {
      await ask(oneOffQuestion);
      return;
    }
    console.log('Type a question ("exit" to quit):');
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    for (;;) {
      const question = (await rl.question("> ")).trim();
      if (!question || question.toLowerCase() === "exit") break;
      await ask(question);
    }
    rl.close();
  } finally {
    mcpServer.close();
  }
}

main().catch((e) => {
  console.error("Fatal:", (e as Error).message);
  process.exit(1);
});
