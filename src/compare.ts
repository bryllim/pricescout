import { candidatesFromToolText } from "./candidates.js";
import { createBrightDataMcpClient, type McpToolClient } from "./mcp-client.js";
import { parsePrices } from "./price-parser.js";
import { buildOffer, rankOffers } from "./ranking.js";
import type { CandidatePage, CompareOptions, CompareResult, Offer } from "./types.js";

export interface CompareRuntime {
  mcpClient?: McpToolClient;
  apiToken?: string;
}

export async function comparePrices(
  options: CompareOptions,
  runtime: CompareRuntime = {}
): Promise<CompareResult> {
  const apiToken = runtime.apiToken ?? process.env.BRIGHTDATA_API_KEY;
  const client =
    runtime.mcpClient ?? (apiToken ? await createBrightDataMcpClient(apiToken) : null);

  if (!client) {
    throw new Error(
      "Missing BRIGHTDATA_API_KEY. Add it to .env or run with --sample."
    );
  }

  const warnings: string[] = [];

  try {
    const candidates = await discoverCandidates(client, options, warnings);
    const offers = await scrapeCandidates(client, candidates, options, warnings);
    const ranked = rankOffers(offers).slice(0, options.maxResults);

    if (ranked.length === 0) {
      warnings.push("No confident prices were found in the scraped public pages.");
    }

    return {
      query: options.query,
      country: options.country,
      currency: options.currency,
      checkedAt: new Date().toISOString(),
      bestOffer: ranked[0] ?? null,
      offers: ranked,
      warnings
    };
  } finally {
    if (!runtime.mcpClient) {
      await client.close();
    }
  }
}

async function discoverCandidates(
  client: McpToolClient,
  options: CompareOptions,
  warnings: string[]
): Promise<CandidatePage[]> {
  const query = `${options.query} buy price`;
  const intent =
    "Find current public product pages from reputable retailers that show prices for this exact tech product.";

  try {
    const discoverText = await client.callTool("discover", {
      query,
      intent,
      country: options.country,
      language: "en",
      num_results: Math.min(options.maxResults * 2, 10),
      remove_duplicates: true
    });

    const candidates = candidatesFromToolText(
      discoverText,
      "discover",
      options.maxResults * 2
    );

    if (candidates.length > 0) {
      return candidates;
    }

    warnings.push("Discover returned no URLs; falling back to search_engine.");
  } catch (error) {
    warnings.push(`Discover failed; falling back to search_engine: ${messageOf(error)}`);
  }

  const searchText = await client.callTool("search_engine", {
    query,
    engine: "google",
    geo_location: options.country.toLowerCase()
  });

  return candidatesFromToolText(searchText, "search_engine", options.maxResults * 2);
}

async function scrapeCandidates(
  client: McpToolClient,
  candidates: CandidatePage[],
  options: CompareOptions,
  warnings: string[]
): Promise<Offer[]> {
  const offers: Offer[] = [];

  for (const candidate of candidates.slice(0, options.maxResults)) {
    try {
      const markdown = await client.callTool("scrape_as_markdown", {
        url: candidate.url
      });
      const prices = parsePrices(markdown, options.currency);
      const bestPagePrice = prices.sort((a, b) => a.price - b.price)[0];

      if (!bestPagePrice) {
        continue;
      }

      offers.push(buildOffer(candidate, bestPagePrice, options.currency));
    } catch (error) {
      warnings.push(`Could not read ${candidate.url}: ${messageOf(error)}`);
    }
  }

  return offers;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
