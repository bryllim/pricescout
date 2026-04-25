import type { CandidatePage, Offer, PriceMatch } from "./types.js";

const MARKETPLACE_HOSTS = new Map<string, string>([
  ["amazon.", "Amazon"],
  ["bestbuy.", "Best Buy"],
  ["walmart.", "Walmart"],
  ["target.", "Target"],
  ["bhphotovideo.", "B&H Photo"],
  ["newegg.", "Newegg"],
  ["adorama.", "Adorama"],
  ["apple.", "Apple"],
  ["dell.", "Dell"],
  ["lenovo.", "Lenovo"],
  ["microcenter.", "Micro Center"],
  ["costco.", "Costco"]
]);

export function buildOffer(
  candidate: CandidatePage,
  priceMatch: PriceMatch,
  fallbackCurrency: string
): Offer {
  const seller = sellerFromUrl(candidate.url);
  const confidence = scoreOffer(candidate, priceMatch);

  return {
    title: cleanTitle(candidate.title),
    seller,
    price: priceMatch.price,
    currency: priceMatch.currency || fallbackCurrency,
    availability: inferAvailability(priceMatch.evidence),
    url: candidate.url,
    confidence,
    evidence: priceMatch.evidence,
    sourceTool: candidate.sourceTool
  };
}

export function rankOffers(offers: Offer[]): Offer[] {
  return dedupeOffers(offers)
    .filter((offer) => offer.price > 0 && Number.isFinite(offer.price))
    .sort((a, b) => {
      if (a.price !== b.price) {
        return a.price - b.price;
      }
      return b.confidence - a.confidence;
    });
}

export function dedupeOffers(offers: Offer[]): Offer[] {
  const byKey = new Map<string, Offer>();

  for (const offer of offers) {
    const key = `${normalizeUrl(offer.url)}:${offer.price}`;
    const existing = byKey.get(key);
    if (!existing || offer.confidence > existing.confidence) {
      byKey.set(key, offer);
    }
  }

  return [...byKey.values()];
}

export function sellerFromUrl(rawUrl: string): string {
  try {
    const host = new URL(rawUrl).hostname.replace(/^www\./, "");
    for (const [needle, name] of MARKETPLACE_HOSTS) {
      if (host.includes(needle)) {
        return name;
      }
    }

    const label = host.split(".")[0] ?? host;
    return label
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  } catch {
    return "Unknown";
  }
}

function scoreOffer(candidate: CandidatePage, priceMatch: PriceMatch): number {
  let score = 0.55;
  const text = `${candidate.title} ${candidate.snippet ?? ""} ${priceMatch.evidence}`;

  if (/\b(in stock|available|ships|add to cart|pickup)\b/i.test(text)) {
    score += 0.15;
  }
  if (/\b(price|sale|buy|deal|shop)\b/i.test(text)) {
    score += 0.1;
  }
  if (sellerFromUrl(candidate.url) !== "Unknown") {
    score += 0.1;
  }
  if (priceMatch.index < 1200) {
    score += 0.1;
  }

  return Math.min(0.95, Number(score.toFixed(2)));
}

function inferAvailability(evidence: string): string {
  if (/\b(out of stock|sold out|unavailable)\b/i.test(evidence)) {
    return "Possibly unavailable";
  }
  if (/\b(in stock|available|ships|add to cart|pickup)\b/i.test(evidence)) {
    return "Likely available";
  }
  return "Unknown";
}

function cleanTitle(title: string): string {
  return title.replace(/\s+/g, " ").trim().slice(0, 120);
}

function normalizeUrl(rawUrl: string): string {
  try {
    const url = new URL(rawUrl);
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_|fbclid|gclid|ref|tag)/i.test(key)) {
        url.searchParams.delete(key);
      }
    }
    return url.toString();
  } catch {
    return rawUrl;
  }
}
