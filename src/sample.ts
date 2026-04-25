import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { CompareResultSchema, type CompareResult } from "./types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

export async function loadSampleResult(): Promise<CompareResult> {
  const path = resolve(__dirname, "../examples/output.json");
  const raw = await readFile(path, "utf8");
  return CompareResultSchema.parse(JSON.parse(raw));
}
