function readEnv(env, key) {
  return (
    env?.[key] ||
    (typeof process !== 'undefined' ? process.env?.[key] : '') ||
    ''
  ).trim()
}

export function getSearchProviderConfig(env = {}) {
  const tavily = readEnv(env, 'TAVILY_API_KEY')
  if (tavily) return { provider: 'tavily', apiKey: tavily }

  const brave = readEnv(env, 'BRAVE_SEARCH_API_KEY')
  if (brave) return { provider: 'brave', apiKey: brave }

  const serper = readEnv(env, 'SERPER_API_KEY')
  if (serper) return { provider: 'serper', apiKey: serper }

  const exa = readEnv(env, 'EXA_API_KEY')
  if (exa) return { provider: 'exa', apiKey: exa }

  return { provider: 'none', apiKey: '' }
}

export function isSearchConfigured(env = {}) {
  return getSearchProviderConfig(env).provider !== 'none'
}

export function cleanSnippetText(value, maxLen = 320) {
  return String(value || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen)
}

function safeHttpUrl(url) {
  try {
    const parsed = new URL(String(url || '').trim())
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString()
    }
    return ''
  } catch {
    return ''
  }
}

export function normalizeSearchResults(rawItems, maxResults = 4) {
  if (!Array.isArray(rawItems)) return []
  const out = []
  for (const item of rawItems) {
    if (!item || typeof item !== 'object') continue
    const url = safeHttpUrl(item.url || item.link)
    const title = cleanSnippetText(item.title, 120)
    const snippet = cleanSnippetText(
      item.snippet || item.description || item.content || item.text,
      360
    )
    if (!url || (!title && !snippet)) continue
    out.push({ title: title || url, url, snippet })
    if (out.length >= maxResults) break
  }
  return out
}

async function fetchProviderResults({ provider, apiKey, query, maxResults, signal }) {
  if (provider === 'tavily') {
    const res = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: apiKey,
        query,
        max_results: maxResults,
        search_depth: 'basic',
      }),
      signal,
    })
    if (!res.ok) return []
    const data = await res.json().catch(() => ({}))
    return normalizeSearchResults(data?.results, maxResults)
  }

  if (provider === 'brave') {
    const url = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=${maxResults}`
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'X-Subscription-Token': apiKey,
      },
      signal,
    })
    if (!res.ok) return []
    const data = await res.json().catch(() => ({}))
    return normalizeSearchResults(data?.web?.results, maxResults)
  }

  if (provider === 'serper') {
    const res = await fetch('https://google.serper.dev/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-KEY': apiKey,
      },
      body: JSON.stringify({ q: query, num: maxResults }),
      signal,
    })
    if (!res.ok) return []
    const data = await res.json().catch(() => ({}))
    return normalizeSearchResults(data?.organic, maxResults)
  }

  if (provider === 'exa') {
    const res = await fetch('https://api.exa.ai/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
      },
      body: JSON.stringify({
        query,
        numResults: maxResults,
        contents: { text: { maxCharacters: 400 } },
      }),
      signal,
    })
    if (!res.ok) return []
    const data = await res.json().catch(() => ({}))
    return normalizeSearchResults(data?.results, maxResults)
  }

  return []
}

/**
 * Queries the configured web search provider with a bounded timeout.
 * Never throws; returns empty results cleanly if unconfigured or unavailable.
 */
export async function searchWeb({ query, env = {}, maxResults = 4, timeoutMs = 3500 }) {
  const cleanQuery = cleanSnippetText(query, 160)
  const cfg = getSearchProviderConfig(env)
  if (!cleanQuery || cfg.provider === 'none') {
    return { configured: cfg.provider !== 'none', provider: cfg.provider, query: cleanQuery, results: [] }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const results = await fetchProviderResults({
      provider: cfg.provider,
      apiKey: cfg.apiKey,
      query: cleanQuery,
      maxResults,
      signal: controller.signal,
    })
    return { configured: true, provider: cfg.provider, query: cleanQuery, results }
  } catch {
    return { configured: true, provider: cfg.provider, query: cleanQuery, results: [] }
  } finally {
    clearTimeout(timer)
  }
}
