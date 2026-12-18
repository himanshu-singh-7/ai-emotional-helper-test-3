/**
 * Ocita Plugin System + Microsoft TokenEconomizer-inspired cost & resilience harness.
 *
 * Keeps core prompt lean by pruning unused tools per turn, compacting older history,
 * enforcing checkpoint continuation on interrupted retries, and housing extensible plugin
 * slots (`tokenEconomizer`, `openui`, `canvasStudio`, `webSearch`, `browser`).
 */

export const DEFAULT_PLUGIN_PREFS = {
  tokenEconomizer: true,
  openui: true,
  canvasStudio: true,
  webSearch: true,
  browser: true,
}

export const OCITA_PLUGINS = [
  {
    id: 'tokenEconomizer',
    name: 'Microsoft TokenEconomizer',
    origin: 'microsoft/TokenEconomizer',
    summary:
      'Prunes unused tool schemas per turn, compacts long chat history, tracks saved tokens, and prevents retry rewrite loops.',
    defaultEnabled: true,
    capabilities: ['tool_pruning', 'history_compaction', 'checkpoint_loop_guard'],
  },
  {
    id: 'openui',
    name: 'OpenUI Balanced Cards',
    origin: 'thesysdev/openui',
    summary:
      'Pairs natural human text with crisp interactive tables, checklists, metrics, and step cards inside chat when structure helps.',
    defaultEnabled: true,
    capabilities: ['generative_ui', 'checklists', 'comparison_tables', 'action_buttons'],
  },
  {
    id: 'canvasStudio',
    name: 'Canvas Studio',
    origin: 'Built-in',
    summary:
      'Codes animated 2D explainer videos, presentation decks, and practice quizzes beside chat with partial-save recovery.',
    defaultEnabled: true,
    capabilities: ['programmatic_video', 'slides', 'quiz'],
  },
  {
    id: 'webSearch',
    name: 'Live Web Grounding',
    origin: 'Built-in',
    summary: 'Grounds factual study or career questions with sanitized live web snippets.',
    defaultEnabled: true,
    capabilities: ['search_grounding'],
  },
  {
    id: 'browser',
    name: 'Browser Reader Agent',
    origin: 'Built-in Agent',
    summary:
      'Reads live web pages/URLs and grounds presentations and explainer videos with real web & Google images.',
    defaultEnabled: true,
    capabilities: ['open_url', 'read_page', 'real_images', 'extract_notes'],
  },
]

const STRUCTURED_UI_RE =
  /\b(compare|difference|vs\.?|versus|plan|schedule|steps|checklist|roadmap|breakdown|pros\s+and\s+cons|table|formula|summary|how\s+does|study\s+for|prepare\s+for)\b/i

const URL_RE = /\bhttps?:\/\/[^\s<>()]+/i
const BARE_DOMAIN_RE =
  /(?<![@.\w/])([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.(?:com|org|net|io|ai|dev|edu|gov|co|app|xyz|in|uk|me|sh|tech|site|club|page)(?:\/[^\s<>()"']*)?)/gi
const BROWSER_INTENT_RE =
  /\b(use\s+(?:the\s+)?browser|open\s+(?:(?:the\s+)?browser|(?:the\s+)?(?:site|website|link|url|page)|https?:\/\/|[a-z0-9-]+\.[a-z]{2,})|browse\s+(?:the\s+)?(?:web|site|page)?|(?:visit|check|inspect|fetch|read)\s+(?:https?:\/\/|[a-z0-9-]+\.[a-z]{2,})|click\s+(?:on\s+)?(?:the\s+)?(?:button|link)|go\s+to\s+(?:https?:\/\/|[a-z0-9-]+\.[a-z]{2,}))\b/i

export function resolvePluginPrefs(raw = {}) {
  return {
    tokenEconomizer: raw?.tokenEconomizer !== false,
    openui: raw?.openui !== false,
    canvasStudio: raw?.canvasStudio !== false,
    webSearch: raw?.webSearch !== false,
    browser: raw?.browser !== false,
  }
}

export function shouldEnableOpenUiForTurn({
  plugins,
  crisis,
  wantCanvas,
  messages,
}) {
  if (!plugins.openui || crisis || wantCanvas !== 'none') return false
  const lastUser = [...(messages || [])].reverse().find((m) => m.role === 'user')?.content || ''
  return STRUCTURED_UI_RE.test(lastUser)
}

export function compactConversationHistory(messages, enabled = true) {
  const list = Array.isArray(messages) ? messages : []
  if (!enabled || list.length <= 8) {
    return { messages: list, compactedCount: 0, charsSaved: 0 }
  }

  const head = list.slice(0, 1)
  const middle = list.slice(1, -5)
  const tail = list.slice(-5)
  let charsSaved = 0

  const compactedMiddle = middle.map((m) => {
    const orig = String(m.content || '')
    const stripped = orig
      .replace(/<openui\b[^>]*>[\s\S]*?<\/openui>/gi, '[UI summary rendered]')
      .replace(/<canvas\b[^>]*>[\s\S]*?<\/canvas>/gi, '[Canvas artifact generated]')
      .replace(/\s+/g, ' ')
      .trim()
    const compact = stripped.length > 260 ? `${stripped.slice(0, 240)}...` : stripped
    charsSaved += Math.max(0, orig.length - compact.length)
    return { ...m, content: compact }
  })

  return {
    messages: [...head, ...compactedMiddle, ...tail],
    compactedCount: middle.length,
    charsSaved,
  }
}

export function buildResumeCheckpointInstruction(resumeDraft) {
  if (!resumeDraft || typeof resumeDraft !== 'object' || !resumeDraft.rawPrefix) return ''
  const rawPrefix = String(resumeDraft.rawPrefix)
  const tail = rawPrefix.slice(-1400)
  const kind = String(resumeDraft.kind || 'canvas')
  return `CHECKPOINT CONTINUATION (Microsoft TokenEconomizer Loop Guard — DO NOT REWRITE FROM SCRATCH):
A previous API attempt already generated part of the <canvas type="${kind}"> output before disconnecting.
- Do NOT repeat earlier prose, already-generated JSON slides/scenes, or opening <canvas> lines.
- Seamlessly continue writing strictly AFTER the exact tail shown below, finishing remaining code/items and closing </canvas>:
<already_generated_tail>
${tail}
</already_generated_tail>`
}

export function runTokenEconomizer({
  plugins,
  crisis,
  wantCanvas,
  hasSearchResults,
  messages,
  resumeDraft,
  hasUrls = false,
  hasBrowserContext = false,
  wantBrowser = false,
}) {
  const economizerOn = plugins.tokenEconomizer !== false
  const enableCanvas = !crisis && wantCanvas !== 'none'
  const enableOpenUi = shouldEnableOpenUiForTurn({ plugins, crisis, wantCanvas, messages })
  const enableSearch = !crisis && plugins.webSearch && Boolean(hasSearchResults)
  const enableBrowser =
    !crisis &&
    plugins.browser &&
    (hasUrls || hasBrowserContext || wantBrowser || wantCanvas === 'video' || wantCanvas === 'presentation')

  const prunedTools = []
  if (economizerOn) {
    if (!enableCanvas) prunedTools.push('canvasStudio')
    if (!enableOpenUi) prunedTools.push('openui')
    if (!enableSearch) prunedTools.push('webSearch')
    if (!enableBrowser) prunedTools.push('browser')
  }

  const { messages: compactedMessages, compactedCount, charsSaved } = compactConversationHistory(
    messages,
    economizerOn
  )

  // Baseline prompt token estimate if every plugin schema + uncompacted history were sent every turn
  const prunedSchemaTokenEst =
    (enableCanvas ? 0 : 950) +
    (enableOpenUi ? 0 : 280) +
    (enableSearch ? 0 : 120) +
    (enableBrowser ? 0 : 160)
  const compactedTokenEst = Math.round(charsSaved / 4)
  const savedTokens = economizerOn ? prunedSchemaTokenEst + compactedTokenEst : 0

  return {
    economizerOn,
    enableCanvas,
    enableOpenUi,
    enableSearch,
    enableBrowser,
    prunedTools,
    compactedMessages,
    compactedCount,
    checkpointNote: buildResumeCheckpointInstruction(resumeDraft),
    stats: {
      activeTools: [
        enableCanvas ? `canvas:${wantCanvas}` : null,
        enableOpenUi ? 'openui' : null,
        enableSearch ? 'webSearch' : null,
        enableBrowser ? 'browser' : null,
      ].filter(Boolean),
      prunedTools,
      savedTokensEst: savedTokens,
      historyCompactedTurns: compactedCount,
      checkpointResumed: Boolean(resumeDraft?.rawPrefix),
    },
  }
}

function extractUrlsFromText(text) {
  const source = String(text || '')
  const out = []
  for (const m of source.matchAll(new RegExp(URL_RE.source, 'gi'))) {
    const clean = m[0].replace(/[.,!?;:'")]+$/g, '')
    if (clean) out.push(clean)
  }
  for (const m of source.matchAll(BARE_DOMAIN_RE)) {
    const clean = m[1].replace(/[.,!?;:'")]+$/g, '')
    if (!clean) continue
    const asHttps = `https://${clean}`
    if (!out.some((existing) => existing.toLowerCase().includes(clean.toLowerCase()))) {
      out.push(asHttps)
    }
  }
  return [...new Set(out)]
}

export function extractUrlsFromTurn(messages = []) {
  const userMsgs = [...(Array.isArray(messages) ? messages : [])].filter((m) => m?.role === 'user').reverse()
  const lastUser = userMsgs[0]?.content || ''
  const currentUrls = extractUrlsFromText(lastUser)
  if (currentUrls.length > 0) return currentUrls.slice(0, 3)

  // If user says "use browser" / "open it" right after mentioning a domain, recover recent URL
  if (BROWSER_INTENT_RE.test(lastUser)) {
    for (const prev of userMsgs.slice(1, 3)) {
      const found = extractUrlsFromText(prev?.content || '')
      if (found.length > 0) return found.slice(0, 3)
    }
  }
  return []
}

export function detectBrowserIntent(messages = [], explicitUrls = null) {
  const normalizedMessages = typeof messages === 'string'
    ? [{ role: 'user', content: messages }]
    : Array.isArray(messages)
      ? messages
      : []
  const urls = Array.isArray(explicitUrls) ? explicitUrls : extractUrlsFromTurn(normalizedMessages)
  if (urls.length > 0) return true
  const lastUser = [...normalizedMessages].reverse().find((m) => m?.role === 'user')?.content || ''
  return BROWSER_INTENT_RE.test(lastUser)
}
