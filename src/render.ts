import chalk from "chalk";
import Table from "cli-table3";
import { formatPrice } from "./price-parser.js";
import type { CompareResult, Offer } from "./types.js";

export function renderResult(result: CompareResult): string {
  const lines: string[] = [];

  lines.push(chalk.bold(`AI PriceScout: ${result.query}`));
  lines.push(chalk.dim(`Checked ${result.checkedAt} · ${result.country}/${result.currency}`));
  lines.push("");

  if (result.bestOffer) {
    lines.push(renderBestOffer(result.bestOffer));
  } else {
    lines.push(chalk.yellow("No best price found."));
  }

  lines.push("");
  lines.push(renderOffersTable(result.offers));

  if (result.warnings.length > 0) {
    lines.push("");
    lines.push(chalk.yellow("Warnings"));
    for (const warning of result.warnings) {
      lines.push(chalk.dim(`- ${warning}`));
    }
  }

  return lines.join("\n");
}

function renderBestOffer(offer: Offer): string {
  return [
    chalk.green.bold(`Best price: ${formatPrice(offer.price, offer.currency)}`),
    chalk.white(`at ${offer.seller}`),
    chalk.dim(`(${Math.round(offer.confidence * 100)}% confidence)`)
  ].join(" ");
}

function renderOffersTable(offers: Offer[]): string {
  if (offers.length === 0) {
    return chalk.dim("No offers to show.");
  }

  const table = new Table({
    head: ["#", "Title", "Seller", "Price", "Availability", "Conf.", "URL"],
    wordWrap: true,
    colWidths: [4, 30, 16, 12, 18, 8, 42]
  });

  offers.forEach((offer, index) => {
    table.push([
      String(index + 1),
      offer.title,
      offer.seller,
      formatPrice(offer.price, offer.currency),
      offer.availability,
      `${Math.round(offer.confidence * 100)}%`,
      offer.url
    ]);
  });

  return table.toString();
}
