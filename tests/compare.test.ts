import { describe, expect, it } from "vitest";
import { comparePrices } from "../src/compare.js";
import type { McpToolClient } from "../src/mcp-client.js";

describe("comparePrices", () => {
  it("uses MCP tools to discover, scrape, and rank offers", async () => {
    const calls: string[] = [];
    const client: McpToolClient = {
      async callTool(name) {
        calls.push(name);
        if (name === "discover") {
          return JSON.stringify([
            {
              title: "Laptop at Best Buy",
              link: "https://www.bestbuy.com/site/laptop",
              description: "Buy laptop"
            },
            {
              title: "Laptop at Amazon",
              link: "https://www.amazon.com/dp/laptop",
              description: "Buy laptop"
            }
          ]);
        }

        if (name === "scrape_as_markdown") {
          return "Laptop in stock. Price $899.00.";
        }

        throw new Error(`Unexpected tool ${name}`);
      },
      async close() {
        calls.push("close");
      }
    };

    const result = await comparePrices(
      {
        query: "test laptop",
        country: "US",
        currency: "USD",
        maxResults: 5
      },
      { mcpClient: client }
    );

    expect(result.bestOffer?.price).toBe(899);
    expect(result.offers).toHaveLength(2);
    expect(calls).toEqual(["discover", "scrape_as_markdown", "scrape_as_markdown"]);
  });

  it("throws a helpful error without credentials", async () => {
    await expect(
      comparePrices({
        query: "test",
        country: "US",
        currency: "USD",
        maxResults: 5
      })
    ).rejects.toThrow("Missing BRIGHTDATA_API_KEY");
  });
});
