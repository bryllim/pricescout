import { describe, expect, it } from "vitest";
import { candidatesFromToolText } from "../src/candidates.js";

describe("candidatesFromToolText", () => {
  it("reads discover JSON links", () => {
    const text = JSON.stringify([
      {
        title: "Product Page",
        link: "https://www.bestbuy.com/site/example",
        description: "Buy product"
      }
    ]);

    expect(candidatesFromToolText(text, "discover", 5)).toEqual([
      {
        title: "Product Page",
        url: "https://www.bestbuy.com/site/example",
        snippet: "Buy product",
        sourceTool: "discover"
      }
    ]);
  });

  it("reads markdown links", () => {
    const text = "[Store](https://store.example/product)";

    expect(candidatesFromToolText(text, "search_engine", 5)[0]).toMatchObject({
      title: "Store",
      url: "https://store.example/product"
    });
  });
});
