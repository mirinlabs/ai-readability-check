export const AI_BOTS = ['OAI-SearchBot', 'GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended']

const LOCAL_TYPES = new Set([
  'LocalBusiness',
  'MedicalBusiness',
  'HealthAndBeautyBusiness',
  'MedicalClinic',
  'DaySpa',
  'HomeAndConstructionBusiness',
  'Plumber',
  'Electrician',
  'HVACBusiness',
  'RoofingContractor',
  'ProfessionalService',
  'Dentist',
  'LegalService',
  'AutoRepair',
  'Restaurant',
  'Store',
])

const PHONE_RE = /(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}/
const BOOKING_RE = /\b(?:book\s+(?:now|online|a|an|appointment|visit|session|consult)|schedule\s+(?:now|online|a|an|appointment|consult|call)|request\s+(?:a\s+)?(?:quote|estimate|appointment|consult)|free\s+(?:quote|estimate|consultation))\b/i

export function parseRobotsTxt(robotsText, hasRobotsTxt = true) {
  const botBlocked = Object.fromEntries(AI_BOTS.map(b => [b, false]))
  const hasSitemap = /^\s*sitemap\s*:/im.test(robotsText || '')
  if (!hasRobotsTxt || !robotsText) return { hasRobotsTxt, hasSitemap, botBlocked }

  const groups = []
  let current = null
  for (const rawLine of robotsText.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim()
    if (!line) {
      current = null
      continue
    }
    const colon = line.indexOf(':')
    if (colon === -1) continue
    const key = line.slice(0, colon).trim().toLowerCase()
    const value = line.slice(colon + 1).trim()
    if (key === 'user-agent') {
      if (!current || current.rules.length > 0) {
        current = { agents: [], rules: [] }
        groups.push(current)
      }
      current.agents.push(value.toLowerCase())
    } else if ((key === 'disallow' || key === 'allow') && current) {
      current.rules.push({ type: key, path: value })
    }
  }

  for (const bot of AI_BOTS) {
    const lower = bot.toLowerCase()
    const specific = groups.filter(g => g.agents.includes(lower))
    const matched = specific.length > 0 ? specific : groups.filter(g => g.agents.includes('*'))
    let longestAllow = -1
    let longestDisallow = -1
    for (const g of matched) {
      for (const r of g.rules) {
        if (!r.path) continue
        if (r.path === '/' || r.path === '/*') {
          if (r.type === 'allow') longestAllow = Math.max(longestAllow, r.path.length)
          if (r.type === 'disallow') longestDisallow = Math.max(longestDisallow, r.path.length)
        }
      }
    }
    botBlocked[bot] = longestDisallow >= 0 && longestDisallow > longestAllow
  }
  return { hasRobotsTxt, hasSitemap, botBlocked }
}

export function extractJsonLdTypes(html) {
  const types = new Set()
  const re = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  let match
  while ((match = re.exec(html || '')) !== null) {
    try {
      const parsed = JSON.parse(match[1].trim())
      const stack = Array.isArray(parsed) ? [...parsed] : [parsed]
      while (stack.length > 0) {
        const node = stack.pop()
        if (!node || typeof node !== 'object') continue
        if (Array.isArray(node['@graph'])) stack.push(...node['@graph'])
        const t = node['@type']
        if (typeof t === 'string') types.add(t)
        else if (Array.isArray(t)) t.forEach(item => typeof item === 'string' && types.add(item))
      }
    } catch {
      // ignore malformed JSON-LD blocks
    }
  }
  const list = [...types]
  const hasLocalBusiness = list.some(t => LOCAL_TYPES.has(t) || t.endsWith('Business'))
  const hasFaqOrService = list.some(t => t === 'FAQPage' || t === 'Service' || t === 'OfferCatalog')
  return { types: list, hasLocalBusiness, hasFaqOrService }
}

function stripTags(html) {
  return (html || '')
    .replace(/<(script|style|noscript|svg|template|iframe)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function analyzeHtml({ url, httpStatus = 200, html = '', robotsText = '', hasRobotsTxt = false, hasLlmsTxt = false }) {
  const low = (html || '').toLowerCase()
  const visible = stripTags(html)
  const visibleWordsNoJs = (visible.match(/\b[A-Za-z0-9']+\b/g) || []).length
  const rawBytes = Buffer.byteLength(html || '', 'utf8')
  const visibleBytes = Buffer.byteLength(visible, 'utf8')
  const htmlSignalRatioPct = Math.round((visibleBytes / Math.max(rawBytes, 1)) * 10000) / 100
  const wafBlocked = httpStatus === 403 || (low.includes('just a moment') && visibleWordsNoJs < 80)
  const robots = parseRobotsTxt(robotsText, hasRobotsTxt)
  const schema = extractJsonLdTypes(html)
  const hasH1 = /<h1\b[^>]*>[\s\S]*?[a-z0-9]{2,}[\s\S]*?<\/h1>/i.test(html)
  const hasCanonical = /<link\b[^>]*rel=["'][^"']*canonical[^"']*["'][^>]*>/i.test(html)
  const noindex = /<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)
  const hasPhone = /href=["']?tel:/i.test(html) || PHONE_RE.test(visible)
  const hasBookingCta = BOOKING_RE.test(visible)

  let score = 0
  if (!wafBlocked) {
    if (!robots.botBlocked['OAI-SearchBot']) score += 15
    if (!robots.botBlocked.PerplexityBot) score += 10
    if (!robots.botBlocked.ClaudeBot) score += 10
    if (!robots.botBlocked.GPTBot) score += 5
  }
  if (visibleWordsNoJs >= 250) score += 15
  else if (visibleWordsNoJs >= 100) score += 8
  if (hasH1) score += 5
  if (hasCanonical && !noindex) score += 5
  if (schema.hasLocalBusiness) score += 15
  if (schema.hasFaqOrService) score += 5
  if (hasPhone) score += 5
  if (hasBookingCta) score += 5
  if (robots.hasSitemap) score += 3
  if (hasLlmsTxt) score += 2

  const tier = score >= 75 ? 'AI-Ready' : score >= 45 ? 'Partial' : 'Poor'
  return {
    url,
    httpStatus,
    wafBlocked,
    score,
    tier,
    visibleWordsNoJs,
    htmlSignalRatioPct,
    hasH1,
    hasCanonical,
    noindex,
    hasPhone,
    hasBookingCta,
    hasLlmsTxt,
    robots,
    schema,
  }
}

export async function auditUrl(rawUrl, timeoutMs = 10000) {
  const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`
  const parsed = new URL(normalized)
  const origin = parsed.origin
  const headers = { 'User-Agent': 'MirinAiReadabilityCheck/1.0 (+https://mirin.com/tools/ai-readability-checker)' }

  async function safeFetch(target) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
      const res = await fetch(target, { headers, redirect: 'follow', signal: controller.signal })
      const text = await res.text()
      return { status: res.status, url: res.url, text }
    } catch {
      return { status: 0, url: target, text: '' }
    } finally {
      clearTimeout(timer)
    }
  }

  const [pageRes, robotsRes, llmsRes] = await Promise.all([
    safeFetch(parsed.toString()),
    safeFetch(`${origin}/robots.txt`),
    safeFetch(`${origin}/llms.txt`),
  ])

  const hasLlmsTxt = llmsRes.status >= 200 && llmsRes.status < 300 && llmsRes.text.trim().length > 20 && !/<html\b/i.test(llmsRes.text)
  return analyzeHtml({
    url: pageRes.url || parsed.toString(),
    httpStatus: pageRes.status,
    html: pageRes.text,
    robotsText: robotsRes.status === 200 ? robotsRes.text : '',
    hasRobotsTxt: robotsRes.status === 200,
    hasLlmsTxt,
  })
}
