# @mirinlabs/ai-readability-check

Zero-dependency Node/Bun CLI and library that checks whether ChatGPT Search (`OAI-SearchBot`), Perplexity (`PerplexityBot`), Claude (`ClaudeBot`), and Google AI (`Google-Extended`) can actually read your live website without JavaScript.

Prefer a visual web report with census percentiles and prioritized fixes? Run the free browser version at **[mirin.com/tools/ai-readability-checker](https://mirin.com/tools/ai-readability-checker)** or connect any AI assistant directly to our hosted MCP server at **[mirin.com/docs/mcp](https://mirin.com/docs/mcp)**.

## What it checks

- **AI Crawler Access (`robots.txt`)**: Evaluates `OAI-SearchBot`, `GPTBot`, `ClaudeBot`, `PerplexityBot`, and `Google-Extended` rules plus `Sitemap:` declarations.
- **WAF / 403 Bot Walls**: Flags `HTTP 403` and bot challenge walls before crawlers even parse HTML (affecting 10.7% of local business sites in [Mirin's 1,063-site 2027 study](https://mirin.com/research/local-business-ai-search-readability-2027)).
- **No-JS Content Density**: Measures raw HTML visible words and signal-to-markup ratio after stripping `<script>`, `<style>`, and `<svg>`.
- **Structured Entity Signals**: Parses `application/ld+json` (`@graph` aware) for `LocalBusiness` subtypes, `FAQPage`, `Service`, and `OfferCatalog`, plus `/llms.txt`, canonical tags, phone numbers, and booking CTAs.

## Quick start (CLI)

```bash
npx github:mirinlabs/ai-readability-check https://mirin.com
npx github:mirinlabs/ai-readability-check https://mirin.com --json
```

## Programmatic API

```js
import { auditUrl } from '@mirinlabs/ai-readability-check'

const report = await auditUrl('https://mirin.com')
console.log(report.score, report.tier, report.schema.types)
```

## Related free tools from Mirin

- [Free AI Search Readability Checker](https://mirin.com/tools/ai-readability-checker)
- [Free LocalBusiness JSON-LD Generator](https://mirin.com/tools/local-business-schema-generator)
- [Mirin MCP Website Auditor](https://mirin.com/docs/mcp) (`https://mcp.mirin.com`)

## License

MIT
