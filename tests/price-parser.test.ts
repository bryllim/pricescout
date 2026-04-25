import { describe, expect, it } from "vitest";
import { formatPrice, parsePrices } from "../src/price-parser.js";

describe("parsePrices", () => {
  it("extracts USD prices with evidence", () => {
    const prices = parsePrices(
      "Sony headphones are in stock. Sale price $349.99 today.",
      "USD"
    );

    expect(prices).toHaveLength(1);
    expect(prices[0]).toMatchObject({
      price: 349.99,
      currency: "USD"
    });
    expect(prices[0]?.evidence).toContain("$349.99");
  });

  it("ignores discounts and monthly financing snippets", () => {
    const prices = parsePrices(
      "Save $50 today. Pay $14.99 per month. Actual price $299.00 in stock.",
      "USD"
    );

    expect(prices.map((price) => price.price)).toEqual([299]);
  });

  it("respects preferred currency", () => {
    const prices = parsePrices("US price $999. UK price £899.", "GBP");

    expect(prices).toHaveLength(1);
    expect(prices[0]?.currency).toBe("GBP");
  });
});

describe("formatPrice", () => {
  it("formats whole number prices without cents", () => {
    expect(formatPrice(899, "USD")).toBe("$899");
  });
});
