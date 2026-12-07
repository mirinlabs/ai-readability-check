#!/usr/bin/env node
import { auditUrl } from '../src/index.js'

const args = process.argv.slice(2)
const url = args.find(a => !a.startsWith('-'))
const asJson = args.includes('--json')

if (!url || args.includes('--help') || args.includes('-h')) {
  console.log(`ai-readability-check (by Mirin Labs)
Audit any live URL for AI crawler access, /llms.txt, LocalBusiness JSON-LD, and no-JS HTML density.

Usage:
  ai-readability-check https://example.com [--json]

Interactive web checker: https://mirin.com/tools/ai-readability-checker`)
  process.exit(0)
}

const result = await auditUrl(url)
if (asJson) {
  console.log(JSON.stringify(result, null, 2))
} else {
  console.log(`URL: ${result.url} (HTTP ${result.httpStatus})`)
  console.log(`Score: ${result.score}/100 (${result.tier})`)
  console.log(`No-JS words: ${result.visibleWordsNoJs} | Signal ratio: ${result.htmlSignalRatioPct}%`)
  console.log(`JSON-LD types: ${result.schema.types.join(', ') || 'none'} | LocalBusiness: ${result.schema.hasLocalBusiness}`)
  console.log(`/llms.txt: ${result.hasLlmsTxt} | Sitemap: ${result.robots.hasSitemap} | WAF blocked: ${result.wafBlocked}`)
  console.log(`AI bots blocked: ${Object.entries(result.robots.botBlocked).filter(([, v]) => v).map(([k]) => k).join(', ') || 'none'}`)
}
process.exit(result.wafBlocked ? 2 : 0)
