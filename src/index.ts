#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { Command } from "commander";
import "dotenv/config";
import { z } from "zod";
import { comparePrices } from "./compare.js";
import { renderResult } from "./render.js";
import { loadSampleResult } from "./sample.js";
import { CompareResultSchema, type CompareResult } from "./types.js";

const CliOptionsSchema = z.object({
  country: z.string().length(2).default(process.env.PRICE_SCOUT_COUNTRY ?? "US"),
  currency: z
    .string()
    .length(3)
    .transform((value) => value.toUpperCase())
    .default(process.env.PRICE_SCOUT_CURRENCY ?? "USD"),
  maxResults: z.coerce
    .number()
    .int()
    .min(1)
    .max(12)
    .default(Number(process.env.PRICE_SCOUT_MAX_RESULTS ?? 8)),
  json: z.boolean().default(false),
  out: z.string().optional(),
  sample: z.boolean().default(false)
});

const program = new Command();

program
  .name("ai-price-scout")
  .description("Compare public web prices for tech products from your terminal.")
  .version("0.1.0");

program
  .command("compare")
  .description("Find and rank public prices for a tech product.")
  .argument("<query...>", "Product name, model, or SKU to compare")
  .option("-c, --country <code>", "2-letter country code", "US")
  .option("--currency <code>", "3-letter currency code", "USD")
  .option("-n, --max-results <number>", "Maximum offers to display", "8")
  .option("--json", "Print machine-readable JSON")
  .option("--out <path>", "Write JSON result to a file")
  .option("--sample", "Use the bundled example output instead of live Bright Data MCP")
  .action(async (queryParts: string[], rawOptions: unknown) => {
    try {
      const query = queryParts.join(" ").trim();
      if (!query) {
        throw new Error("Please provide a product query.");
      }

      const options = CliOptionsSchema.parse(rawOptions);
      const result = options.sample
        ? await sampleForQuery(query)
        : await comparePrices({
            query,
            country: options.country.toUpperCase(),
            currency: options.currency,
            maxResults: options.maxResults
          });

      if (options.out) {
        await writeJson(options.out, result);
      }

      process.stdout.write(
        options.json
          ? `${JSON.stringify(result, null, 2)}\n`
          : `${renderResult(result)}\n`
      );
    } catch (error) {
      process.stderr.write(`Error: ${messageOf(error)}\n`);
      process.exitCode = 1;
    }
  });

program.parseAsync();

async function sampleForQuery(query: string): Promise<CompareResult> {
  const sample = await loadSampleResult();
  return CompareResultSchema.parse({
    ...sample,
    query,
    checkedAt: new Date().toISOString()
  });
}

async function writeJson(path: string, result: CompareResult): Promise<void> {
  const absolutePath = resolve(path);
  await mkdir(dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, `${JSON.stringify(result, null, 2)}\n`, "utf8");
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
