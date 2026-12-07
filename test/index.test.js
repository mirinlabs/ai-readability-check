import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzeHtml, extractJsonLdTypes, parseRobotsTxt } from '../src/index.js'

test('detects specific AI crawler disallow rules in robots.txt', () => {
  const res = parseRobotsTxt('User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nAllow: /\nSitemap: https://example.com/sitemap.xml\n', true)
  assert.equal(res.botBlocked.GPTBot, true)
  assert.equal(res.botBlocked['OAI-SearchBot'], false)
  assert.equal(res.hasSitemap, true)
})

test('extracts LocalBusiness and FAQPage from @graph JSON-LD', () => {
  const html = '<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"HVACBusiness","name":"Cool Air"},{"@type":"FAQPage"}]}</script>'
  const res = extractJsonLdTypes(html)
  assert.equal(res.hasLocalBusiness, true)
  assert.equal(res.hasFaqOrService, true)
})

test('scores clean server-rendered local site as AI-Ready', () => {
  const body = 'Licensed Austin plumber providing same-day water heater installation and leak repair. '.repeat(25)
  const html = `<html><head><link rel="canonical" href="https://example.com"><script type="application/ld+json">{"@context":"https://schema.org","@type":"Plumber","name":"River Plumbing"}</script></head><body><h1>River Plumbing Austin</h1><p>${body}</p><a href="tel:5125550100">(512) 555-0100</a><a href="/quote">Request a free estimate</a></body></html>`
  const res = analyzeHtml({
    url: 'https://example.com',
    httpStatus: 200,
    html,
    robotsText: 'User-agent: *\nAllow: /\nSitemap: https://example.com/sitemap.xml',
    hasRobotsTxt: true,
    hasLlmsTxt: true,
  })
  assert.equal(res.tier, 'AI-Ready')
  assert.ok(res.score >= 85)
})

test('flags Cloudflare or 403 WAF challenge walls', () => {
  const res = analyzeHtml({ url: 'https://blocked.example.com', httpStatus: 403, html: '<title>Just a moment...</title>' })
  assert.equal(res.wafBlocked, true)
  assert.equal(res.tier, 'Poor')
})
