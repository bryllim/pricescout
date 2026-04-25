import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

export interface McpToolClient {
  callTool(name: string, args: Record<string, unknown>): Promise<string>;
  close(): Promise<void>;
}

export async function createBrightDataMcpClient(
  apiToken: string
): Promise<McpToolClient> {
  const client = new Client({
    name: "ai-price-scout",
    version: "0.1.0"
  });

  const transport = new StdioClientTransport({
    command: "npx",
    args: ["-y", "@brightdata/mcp"],
    env: {
      ...process.env,
      API_TOKEN: apiToken
    }
  });

  await client.connect(transport);

  return {
    async callTool(name, args) {
      const response = await client.callTool({
        name,
        arguments: args
      });
      return mcpResponseToText(response);
    },
    async close() {
      await client.close();
    }
  };
}

function mcpResponseToText(response: unknown): string {
  if (
    response &&
    typeof response === "object" &&
    "content" in response &&
    Array.isArray(response.content)
  ) {
    return response.content
      .map((part) => {
        if (part && typeof part === "object" && "text" in part) {
          return String(part.text);
        }
        return JSON.stringify(part);
      })
      .join("\n");
  }

  return typeof response === "string" ? response : JSON.stringify(response);
}
