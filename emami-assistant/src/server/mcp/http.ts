// MCP HTTP server (CLAUDE.md §5): Streamable HTTP on localhost, stateless.
// Every POST /mcp: Bearer token → demo user → a fresh per-request Server with only that user's tools + a fresh
// transport. No sessions, nothing shared between requests.
//
// Run: npm run mcp   (serves the files written by `npm run seed`, on MCP_PORT, bound to 127.0.0.1 only)

import { existsSync } from "node:fs";
import type { Server as HttpServer } from "node:http";
import type { AddressInfo } from "node:net";
import { pathToFileURL } from "node:url";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import type { Express, Request, Response } from "express";
import { localToday } from "../core/dates";
import { userFromAuthHeader } from "../core/users";
import { FakeAqmsAdapter } from "../data/fakeAqmsAdapter";
import { createServer, type McpDeps } from "./createServer";

export const MCP_PATH = "/mcp";

export { userFromAuthHeader }; // moved to core/users.ts (also used by the web API routes)

function jsonRpcError(res: Response, status: number, message: string): void {
  // Same message for a missing and a wrong token: never hint at which tokens exist.
  res.status(status).json({ jsonrpc: "2.0", error: { code: -32001, message }, id: null });
}

export function createMcpApp(deps: McpDeps): Express {
  // createMcpExpressApp: 127.0.0.1 host-header check (DNS rebinding protection) + JSON body limit (100 KB).
  const app = createMcpExpressApp({ host: "127.0.0.1" });

  app.post(MCP_PATH, async (req: Request, res: Response) => {
    const user = userFromAuthHeader(req.headers.authorization);
    if (!user) return jsonRpcError(res, 401, "Unauthorized");

    const server = createServer(user, deps);
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    res.on("close", () => {
      void transport.close();
      void server.close();
    });
    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (e) {
      console.error("[mcp] request failed:", (e as Error).message);
      if (!res.headersSent) jsonRpcError(res, 500, "Internal error");
    }
  });

  // Stateless server: no SSE stream to open (GET) and no session to end (DELETE).
  const notAllowed = (_req: Request, res: Response) => {
    res.status(405).set("Allow", "POST").json({ jsonrpc: "2.0", error: { code: -32000, message: "Method not allowed" }, id: null });
  };
  app.get(MCP_PATH, notAllowed);
  app.delete(MCP_PATH, notAllowed);

  return app;
}

/** Starts the app on 127.0.0.1:port (0 = any free port). Resolves with the server and the port in use. */
export function listen(app: Express, port: number): Promise<{ server: HttpServer; port: number }> {
  return new Promise((resolve, reject) => {
    const server = app.listen(port, "127.0.0.1", () => resolve({ server, port: (server.address() as AddressInfo).port }));
    server.on("error", reject);
  });
}

/** Deps for real runs: the seeded JSON files and the machine's clock. */
export function defaultDeps(): McpDeps {
  return { data: FakeAqmsAdapter.fromFiles(), today: () => localToday(), now: () => new Date().toISOString() };
}

/** Starts the MCP server on MCP_PORT for real runs (npm run mcp, and in-process from the CLIs). */
export async function startMcpServer(port = Number(process.env.MCP_PORT ?? 3001)): Promise<{ server: HttpServer; port: number }> {
  return listen(createMcpApp(defaultDeps()), port);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (existsSync(".env")) process.loadEnvFile(".env");
  startMcpServer()
    .then(({ port }) => console.log(`MCP server on http://127.0.0.1:${port}${MCP_PATH} (send Authorization: Bearer <demo token>)`))
    .catch((e: Error) => {
      console.error("MCP server failed to start:", e.message);
      process.exit(1);
    });
}
