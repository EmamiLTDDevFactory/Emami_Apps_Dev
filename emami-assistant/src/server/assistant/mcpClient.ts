// The orchestrator's way to the MCP server: list this user's tools and call one, always with the user's token.
// Each call opens a short-lived connection (the server is stateless; on localhost this costs milliseconds).

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import type { McpCallOutcome } from "../mcp/createServer";

export type McpClientLike = {
  listTools(token: string): Promise<Tool[]>;
  callTool(token: string, name: string, args: Record<string, unknown>): Promise<McpCallOutcome>;
};

export function createMcpClient(url: string): McpClientLike {
  async function withClient<T>(token: string, fn: (client: Client) => Promise<T>): Promise<T> {
    const client = new Client({ name: "emami-assistant-orchestrator", version: "0.1.0" });
    const transport = new StreamableHTTPClientTransport(new URL(url), {
      requestInit: { headers: { Authorization: `Bearer ${token}` } },
    });
    await client.connect(transport);
    try {
      return await fn(client);
    } finally {
      await client.close();
    }
  }

  return {
    listTools: (token) => withClient(token, async (c) => (await c.listTools()).tools),
    callTool: (token, name, args) =>
      withClient(token, async (c) => {
        const res = await c.callTool({ name, arguments: args });
        const outcome = res.structuredContent as McpCallOutcome | undefined;
        if (!outcome || typeof outcome !== "object" || !("decision" in outcome)) throw new Error("MCP reply without an outcome");
        return outcome;
      }),
  };
}

export function mcpUrlFromEnv(env: Record<string, string | undefined> = process.env): string {
  return `http://127.0.0.1:${env.MCP_PORT ?? 3001}/mcp`;
}
