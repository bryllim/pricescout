# AI PriceScout

Terminal price comparison for tech products using Bright Data MCP.

Type a product name, get a ranked table of public web offers, and optionally save the result as JSON. The live mode uses Bright Data Discover API to find relevant public pages and Web Unlocker through Bright Data MCP to read pages as markdown with reduced scraper maintenance.

> I built this with Bright Data Discover API and Web Unlocker, and my agent calls them via MCP. This works on Bright Data's free tier.

## Quick Start

```bash
pnpm install
pnpm compare "sony wh-1000xm6"
```

No Bright Data key yet? Try the bundled sample:

```bash
pnpm compare "macbook air m4" --sample
pnpm compare "sony wh-1000xm6" --json --sample
```

## Setup

Create a `.env` file:

```bash
cp .env.example .env
```

Add your Bright Data API key:

```bash
BRIGHTDATA_API_KEY=your_bright_data_api_key_here
```

The CLI starts Bright Data MCP locally with:

```bash
npx -y @brightdata/mcp
```

It passes your key as `API_TOKEN` to the MCP server. Your token stays local and is never printed.

## Commands

```bash
pnpm compare "macbook air m4"
pnpm compare "macbook air m4" --json
pnpm compare "macbook air m4" --out examples/output.json
pnpm compare "macbook air m4" --sample
```

## Example Output

See:

- [`examples/output.json`](examples/output.json)
- [`examples/terminal-demo.txt`](examples/terminal-demo.txt)
- [`examples/terminal-screenshot.svg`](examples/terminal-screenshot.svg)

```text
Best price: $899 at Best Buy (90% confidence)
```

The table includes rank, product title, seller, price, availability, confidence, and URL.

## How It Works

1. `discover` finds likely public product and retailer pages.
2. `search_engine` is used as a fallback if discovery returns no URLs.
3. `scrape_as_markdown` reads candidate pages through Bright Data Web Unlocker.
4. AI PriceScout extracts conservative price matches, removes duplicates, and ranks by lowest valid price plus confidence.

This project is intentionally about responsible public web data collection and engineering outcomes. It does not include target-specific evasion tactics, and it avoids claims like "always works." Bright Data is used as a production-grade reliability layer that can reduce maintenance for public web data features.

## Development

```bash
pnpm test
pnpm lint
pnpm build
```

Live smoke test:

```bash
BRIGHTDATA_API_KEY=... pnpm compare "macbook air m4"
```

## License

MIT
