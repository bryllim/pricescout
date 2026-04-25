import { describe, expect, it } from "vitest";
import { buildOffer, rankOffers, sellerFromUrl } from "../src/ranking.js";
import type { CandidatePage, PriceMatch } from "../src/types.js";

describe("sellerFromUrl", () => {
  it("recognizes known retailer hosts", () => {
    expect(sellerFromUrl("https://www.bestbuy.com/site/example")).toBe("Best Buy");
    expect(sellerFromUrl("https://www.amazon.com/dp/example")).toBe("Amazon");
  });

  it("falls back to title-cased host labels", () => {
    expect(sellerFromUrl("https://example-store.com/product")).toBe(
      "Example Store"
    );
  });
});

describe("rankOffers", () => {
  it("sorts by lowest price, then confidence", () => {
    const offers = [
      offer("A", 999, 0.95, "https://a.example/product"),
      offer("B", 899, 0.7, "https://b.example/product"),
      offer("C", 899, 0.9, "https://c.example/product")
    ];

    expect(rankOffers(offers).map((item) => item.title)).toEqual(["C", "B", "A"]);
  });

  it("dedupes by normalized URL and price", () => {
    const offers = [
      offer("A", 999, 0.7, "https://a.example/product?utm_source=x"),
      offer("A better", 999, 0.9, "https://a.example/product")
    ];

    const ranked = rankOffers(offers);
    expect(ranked).toHaveLength(1);
    expect(ranked[0]?.title).toBe("A better");
  });
});

describe("buildOffer", () => {
  it("infers availability and seller", () => {
    const candidate: CandidatePage = {
      title: "Laptop",
      seller: "ignored",
      url: "https://www.bestbuy.com/site/laptop",
      sourceTool: "discover"
    } as CandidatePage;
    const price: PriceMatch = {
      price: 899,
      currency: "USD",
      evidence: "Laptop is in stock for $899.00",
      index: 20
    };

    expect(buildOffer(candidate, price, "USD")).toMatchObject({
      seller: "Best Buy",
      availability: "Likely available"
    });
  });
});

function offer(title: string, price: number, confidence: number, url: string) {
  return {
    title,
    seller: "Shop",
    price,
    currency: "USD",
    availability: "Unknown",
    url,
    confidence,
    evidence: `$${price}`,
    sourceTool: "test"
  };
}
