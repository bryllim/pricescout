import type { CandidatePage } from "./types.js";

const SHOPPING_HOST_HINTS =
  /(amazon|bestbuy|walmart|target|newegg|bhphotovideo|adorama|apple|dell|lenovo|microcenter|costco|shop|store|product|buy)/i;

export function candidatesFromToolText(
  text: string,
  sourceTool: string,
  maxResults: number
): CandidatePage[] {
  const parsed = tryParseJson(text);
  const rawCandidates = parsed
    ? candidatesFromJson(parsed, sourceTool)
    : candidatesFromMarkdown(text, sourceTool);

  return dedupeCandidates(rawCandidates)
    .sort((a, b) => scoreCandidate(b) - scoreCandidate(a))
    .slice(0, maxResults);
}

function candidatesFromJson(value: unknown, sourceTool: string): CandidatePage[] {
  const candidates: CandidatePage[] = [];

  function visit(node: unknown): void {
    if (Array.isArray(node)) {
      for (const item of node) {
        visit(item);
      }
      return;
    }

    if (!node || typeof node !== "object") {
      return;
    }

    const record = node as Record<string, unknown>;
    const url = stringValue(record.url ?? record.link ?? record.href);
    const title = stringValue(record.title ?? record.name);
    const snippet = stringValue(
      record.description ?? record.snippet ?? record.summary
    );

    if (url && isHttpUrl(url)) {
      candidates.push({
        title: title || url,
        url,
        snippet,
        sourceTool
      });
    }

    for (const nested of Object.values(record)) {
      if (typeof nested === "object") {
        visit(nested);
      }
    }
  }

  visit(value);
  return candidates;
}

function candidatesFromMarkdown(text: string, sourceTool: string): CandidatePage[] {
  const candidates: CandidatePage[] = [];
  const markdownLinkPattern = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;

  for (const match of text.matchAll(markdownLinkPattern)) {
    candidates.push({
      title: match[1] ?? match[2] ?? "Result",
      url: stripTrailingPunctuation(match[2] ?? ""),
      snippet: "",
      sourceTool
    });
  }

  const bareUrlPattern = /https?:\/\/[^\s)]+/g;
  for (const match of text.matchAll(bareUrlPattern)) {
    candidates.push({
      title: match[0] ?? "Result",
      url: stripTrailingPunctuation(match[0] ?? ""),
      snippet: "",
      sourceTool
    });
  }

  return candidates;
}

function dedupeCandidates(candidates: CandidatePage[]): CandidatePage[] {
  const seen = new Set<string>();
  const deduped: CandidatePage[] = [];

  for (const candidate of candidates) {
    if (!isHttpUrl(candidate.url)) {
      continue;
    }

    const key = normalizeUrl(candidate.url);
    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    deduped.push(candidate);
  }

  return deduped;
}

function scoreCandidate(candidate: CandidatePage): number {
  const text = `${candidate.title} ${candidate.snippet} ${candidate.url}`;
  let score = 0;

  if (SHOPPING_HOST_HINTS.test(text)) {
    score += 3;
  }
  if (/\b(price|buy|deal|sale|shop|product)\b/i.test(text)) {
    score += 2;
  }
  if (/\/(product|dp|ip|p|sku|site)\b/i.test(candidate.url)) {
    score += 1;
  }

  return score;
}

function normalizeUrl(rawUrl: string): string {
  try {
    const url = new URL(rawUrl);
    url.hash = "";
    return url.toString();
  } catch {
    return rawUrl;
  }
}

function stripTrailingPunctuation(url: string): string {
  return url.replace(/[),.;]+$/g, "");
}

function tryParseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function stringValue(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function isHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}
