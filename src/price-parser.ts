import type { PriceMatch } from "./types.js";

const CURRENCY_SYMBOLS: Record<string, string> = {
  "$": "USD",
  "US$": "USD",
  "£": "GBP",
  "€": "EUR",
  "CA$": "CAD",
  "A$": "AUD"
};

const CODE_TO_SYMBOL: Record<string, string[]> = {
  USD: ["$", "US$"],
  GBP: ["£"],
  EUR: ["€"],
  CAD: ["CA$"],
  AUD: ["A$"]
};

const PRICE_PATTERN =
  /(?<prefix>US\$|CA\$|A\$|\$|£|€)?\s*(?<amount>(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{2})?)\s*(?<suffix>USD|GBP|EUR|CAD|AUD)?/gi;

const NEGATIVE_CONTEXT =
  /\b(save|saving|discount|coupon|trade-in|trade in|per month|monthly|points|cashback|cash back|apr|financing)\b/i;

export function parsePrices(
  text: string,
  preferredCurrency = "USD"
): PriceMatch[] {
  const matches: PriceMatch[] = [];
  for (const match of text.matchAll(PRICE_PATTERN)) {
    const groups = match.groups ?? {};
    const prefix = groups.prefix?.trim();
    const suffix = groups.suffix?.trim().toUpperCase();
    const amount = groups.amount;
    const currency = suffix ?? (prefix ? CURRENCY_SYMBOLS[prefix] : undefined);

    if (!amount || !currency) {
      continue;
    }

    if (!isPreferredCurrency(currency, preferredCurrency)) {
      continue;
    }

    const price = Number(amount.replace(/,/g, ""));
    if (!Number.isFinite(price) || price < 5) {
      continue;
    }

    const index = match.index ?? 0;
    const immediateContext = snippetAround(text, index, match[0].length, 16);
    const evidence = snippetAround(text, index, match[0].length);
    if (NEGATIVE_CONTEXT.test(immediateContext)) {
      continue;
    }

    matches.push({
      price,
      currency,
      evidence,
      index
    });
  }

  return dedupePriceMatches(matches).sort((a, b) => a.index - b.index);
}

export function formatPrice(price: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: price % 1 === 0 ? 0 : 2
  }).format(price);
}

function isPreferredCurrency(currency: string, preferredCurrency: string): boolean {
  if (currency === preferredCurrency) {
    return true;
  }

  const preferredSymbols = CODE_TO_SYMBOL[preferredCurrency] ?? [];
  return preferredSymbols.some((symbol) => CURRENCY_SYMBOLS[symbol] === currency);
}

function dedupePriceMatches(matches: PriceMatch[]): PriceMatch[] {
  const seen = new Set<string>();
  return matches.filter((match) => {
    const key = `${match.currency}:${match.price}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

function snippetAround(
  text: string,
  index: number,
  length: number,
  radius = 90
): string {
  const start = Math.max(0, index - radius);
  const end = Math.min(text.length, index + length + radius);
  return text
    .slice(start, end)
    .replace(/\s+/g, " ")
    .trim();
}
