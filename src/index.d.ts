export const AI_BOTS: readonly ['OAI-SearchBot', 'GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended']

export interface RobotsEvaluation {
  hasRobotsTxt: boolean
  hasSitemap: boolean
  botBlocked: Record<string, boolean>
}

export interface SchemaEvaluation {
  types: string[]
  hasLocalBusiness: boolean
  hasFaqOrService: boolean
}

export interface AiReadabilityResult {
  url: string
  httpStatus: number
  wafBlocked: boolean
  score: number
  tier: 'AI-Ready' | 'Partial' | 'Poor'
  visibleWordsNoJs: number
  htmlSignalRatioPct: number
  hasH1: boolean
  hasCanonical: boolean
  noindex: boolean
  hasPhone: boolean
  hasBookingCta: boolean
  hasLlmsTxt: boolean
  robots: RobotsEvaluation
  schema: SchemaEvaluation
}

export function parseRobotsTxt(robotsText: string, hasRobotsTxt?: boolean): RobotsEvaluation
export function extractJsonLdTypes(html: string): SchemaEvaluation
export function analyzeHtml(input: {
  url: string
  httpStatus?: number
  html?: string
  robotsText?: string
  hasRobotsTxt?: boolean
  hasLlmsTxt?: boolean
}): AiReadabilityResult
export function auditUrl(rawUrl: string, timeoutMs?: number): Promise<AiReadabilityResult>
