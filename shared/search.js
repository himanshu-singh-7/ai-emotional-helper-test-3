function readEnv(env, key) {
  return (
    env?.[key] ||
    (typeof process !== 'undefined' ? process.env?.[key] : '') ||
    ''
  ).trim()
}

const BROWSER_UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'

const WIKI_UA = 'OcitaCompanion/1.0 (+https://github.com)'

const BLOCKED_IMAGE_HOST_RE =
  /(shutterstock|gettyimages|istockphoto|alamy|123rf|dreamstime|depositphotos|vecteezy|doubleclick|googlesyndication|scorecardresearch|pixel\.|adservice|1x1)/i

export function isSafePublicUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || '').trim())
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return ''
    if (parsed.username || parsed.password) return ''
    const host = parsed.hostname.toLowerCase()
    if (!host) return ''
    if (
      host === 'localhost' ||
      host.endsWith('.localhost') ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host === '[::1]'
    ) {
      return ''
    }
    if (/^127\.\d+\.\d+\.\d+$/.test(host)) return ''
    if (/^10\.\d+\.\d+\.\d+$/.test(host)) return ''
    if (/^192\.168\.\d+\.\d+$/.test(host)) return ''
    if (/^169\.254\.\d+\.\d+$/.test(host)) return ''
    const m172 = host.match(/^172\.(\d+)\.\d+\.\d+$/)
    if (m172 && Number(m172[1]) >= 16 && Number(m172[1]) <= 31) return ''
    if (/^fc00:|^fd00:|^fe80:/i.test(host.replace(/^\[|\]$/g, ''))) return ''
    return parsed.toString()
  } catch {
    return ''
  }
}

export function getSearchProviderConfig(env = {}) {
  const serper = readEnv(env, 'SERPER_API_KEY')
  const googleKey = readEnv(env, 'GOOGLE_CSE_API_KEY') || readEnv(env, 'GOOGLE_API_KEY')
  const googleCx = readEnv(env, 'GOOGLE_CSE_CX') || readEnv(env, 'GOOGLE_CX')
  const tavily = readEnv(env, 'TAVILY_API_KEY')
  const brave = readEnv(env, 'BRAVE_SEARCH_API_KEY')
  const exa = readEnv(env, 'EXA_API_KEY')

  const geminiKey = readEnv(env, 'GEMINI_API_KEY') || readEnv(env, 'GOOGLE_AI_API_KEY')

  if (tavily) return { provider: 'tavily', apiKey: tavily }
  if (brave) return { provider: 'brave', apiKey: brave }
  if (serper) return { provider: 'serper', apiKey: serper }
  if (googleKey && googleCx) return { provider: 'google_cse', apiKey: googleKey, cx: googleCx }
  if (exa) return { provider: 'exa', apiKey: exa }
  if (geminiKey) return { provider: 'gemini_search', apiKey: geminiKey }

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
  return isSafePublicUrl(url)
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

export function normalizeImageResults(rawItems, maxResults = 6) {
  if (!Array.isArray(rawItems)) return []
  const seen = new Set()
  const out = []
  for (const item of rawItems) {
    if (!item || typeof item !== 'object') continue
    const url = safeHttpUrl(item.url || item.imageUrl || item.image || item.link || item.original)
    const fallbackUrl = safeHttpUrl(item.fallbackUrl || item.thumbnail || item.thumbUrl || '')
    const bestUrl = url || fallbackUrl
    if (!bestUrl || seen.has(bestUrl) || BLOCKED_IMAGE_HOST_RE.test(bestUrl)) continue
    if (/\.ico(\?|$)/i.test(bestUrl) && out.length > 0) continue
    if (/^data:/i.test(bestUrl)) continue

    seen.add(bestUrl)
    const width = Number(item.width) || 0
    const height = Number(item.height) || 0
    if ((width > 0 && width < 48) || (height > 0 && height < 48)) continue

    out.push({
      url: bestUrl,
      fallbackUrl: fallbackUrl && fallbackUrl !== bestUrl ? fallbackUrl : undefined,
      title: cleanSnippetText(item.title || item.alt || 'Reference visual', 100),
      source: cleanSnippetText(item.source || item.domain || item.contextLink || '', 60),
      kind: ['logo', 'portrait', 'photo', 'diagram'].includes(item.kind) ? item.kind : 'photo',
      provider: cleanSnippetText(item.provider || 'web', 32),
      width: width || undefined,
      height: height || undefined,
    })
    if (out.length >= maxResults) break
  }
  return out
}

async function fetchProviderResults({ provider, apiKey, cx, query, maxResults, signal }) {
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

  if (provider === 'google_cse') {
    const url = `https://www.googleapis.com/customsearch/v1?key=${encodeURIComponent(apiKey)}&cx=${encodeURIComponent(cx)}&q=${encodeURIComponent(query)}&num=${Math.min(10, maxResults)}`
    const res = await fetch(url, { method: 'GET', signal })
    if (!res.ok) return []
    const data = await res.json().catch(() => ({}))
    return normalizeSearchResults(data?.items, maxResults)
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

  if (provider === 'gemini_search') {
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent'
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `Summarize key factual details and official links for: ${query}` }] }],
        tools: [{ google_search: {} }],
      }),
      signal,
    })
    if (!res.ok) return []
    const data = await res.json().catch(() => ({}))
    const cand = data?.candidates?.[0]
    const answerText = cleanSnippetText(
      (cand?.content?.parts || []).map((p) => p?.text || '').join(' '),
      360
    )
    const chunks = cand?.groundingMetadata?.groundingChunks || []
    const rawItems = chunks
      .map((c, idx) =>
        c?.web?.uri
          ? {
              url: c.web.uri,
              title: c.web.title || query,
              snippet: idx === 0 && answerText ? answerText : c.web.title || query,
            }
          : null
      )
      .filter(Boolean)
    return normalizeSearchResults(rawItems, maxResults)
  }

  return []
}

async function fetchWikipediaSummaryResults(query, maxResults = 3, signal) {
  try {
    const openUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(query)}&limit=${maxResults}&format=json`
    const openRes = await fetch(openUrl, {
      headers: { 'User-Agent': WIKI_UA },
      signal,
    })
    if (!openRes.ok) return []
    const openData = await openRes.json().catch(() => null)
    const titles = Array.isArray(openData?.[1]) ? openData[1].filter(Boolean) : []
    const urls = Array.isArray(openData?.[3]) ? openData[3] : []
    if (!titles.length) return []

    const infoUrl = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(titles.join('|'))}&prop=extracts|pageimages|info&inprop=url&exintro=1&explaintext=1&exchars=360&piprop=thumbnail&pithumbsize=960&format=json`
    const infoRes = await fetch(infoUrl, {
      headers: { 'User-Agent': WIKI_UA },
      signal,
    })
    if (!infoRes.ok) {
      return normalizeSearchResults(
        titles.map((t, idx) => ({ title: t, url: urls[idx], snippet: t })),
        maxResults
      )
    }
    const infoData = await infoRes.json().catch(() => ({}))
    const pages = Object.values(infoData?.query?.pages || {})
    return normalizeSearchResults(
      pages
        .filter((p) => p && !p.missing)
        .map((p) => ({
          title: p.title,
          url: p.fullurl || `https://en.wikipedia.org/wiki/${encodeURIComponent(String(p.title || '').replace(/\s+/g, '_'))}`,
          snippet: p.extract || p.title,
        })),
      maxResults
    )
  } catch {
    return []
  }
}

/**
 * Queries the configured web search provider with a bounded timeout,
 * falling back to Wikipedia opensearch/extracts when no search API key is set.
 * Never throws; returns empty results cleanly if offline or unavailable.
 */
export async function searchWeb({ query, env = {}, maxResults = 4, timeoutMs = 3500 }) {
  const cleanQuery = cleanSnippetText(query, 160)
  const cfg = getSearchProviderConfig(env)
  if (!cleanQuery) {
    return { configured: cfg.provider !== 'none', provider: cfg.provider, query: cleanQuery, results: [] }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    if (cfg.provider !== 'none') {
      const results = await fetchProviderResults({
        provider: cfg.provider,
        apiKey: cfg.apiKey,
        cx: cfg.cx,
        query: cleanQuery,
        maxResults,
        signal: controller.signal,
      })
      if (results.length > 0) {
        return { configured: true, provider: cfg.provider, query: cleanQuery, results }
      }
    }

    const wikiResults = await fetchWikipediaSummaryResults(cleanQuery, maxResults, controller.signal)
    return {
      configured: cfg.provider !== 'none',
      provider: wikiResults.length ? 'wikipedia' : cfg.provider,
      query: cleanQuery,
      results: wikiResults,
    }
  } catch {
    return { configured: cfg.provider !== 'none', provider: cfg.provider, query: cleanQuery, results: [] }
  } finally {
    clearTimeout(timer)
  }
}

async function fetchDuckDuckGoImages(query, kind, maxResults, signal) {
  try {
    const landingRes = await fetch(
      `https://duckduckgo.com/?q=${encodeURIComponent(query)}&iax=images&ia=images`,
      { headers: { 'User-Agent': BROWSER_UA }, signal }
    )
    if (!landingRes.ok) return []
    const html = await landingRes.text()
    const vqd =
      html.match(/vqd=([^&"']+)/)?.[1] ||
      html.match(/vqd\s*[:=]\s*["']([^"']+)["']/)?.[1]
    if (!vqd) return []

    const imgRes = await fetch(
      `https://duckduckgo.com/i.js?l=us-en&o=json&q=${encodeURIComponent(query)}&vqd=${encodeURIComponent(vqd)}&f=,,,,,&p=1`,
      {
        headers: {
          'User-Agent': BROWSER_UA,
          Referer: 'https://duckduckgo.com/',
        },
        signal,
      }
    )
    if (!imgRes.ok) return []
    const data = await imgRes.json().catch(() => ({}))
    return normalizeImageResults(
      (data?.results || []).map((r) => ({
        url: r.image,
        thumbnail: r.thumbnail,
        title: r.title,
        source: r.source || 'web',
        width: r.width,
        height: r.height,
        kind,
        provider: 'duckduckgo',
      })),
      maxResults
    )
  } catch {
    return []
  }
}

async function fetchWikipediaImages(query, kind, maxResults, signal) {
  try {
    const openRes = await fetch(
      `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(query.replace(/\b(logo|portrait|photo)\b/gi, '').trim() || query)}&limit=${maxResults}&format=json`,
      { headers: { 'User-Agent': WIKI_UA }, signal }
    )
    if (!openRes.ok) return []
    const openData = await openRes.json().catch(() => null)
    const titles = Array.isArray(openData?.[1]) ? openData[1].filter(Boolean) : []
    if (!titles.length) return []

    const imgRes = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(titles.join('|'))}&prop=pageimages&piprop=thumbnail&pithumbsize=960&format=json`,
      { headers: { 'User-Agent': WIKI_UA }, signal }
    )
    if (!imgRes.ok) return []
    const imgData = await imgRes.json().catch(() => ({}))
    const pages = Object.values(imgData?.query?.pages || {})
    return normalizeImageResults(
      pages
        .filter((p) => p?.thumbnail?.source)
        .map((p) => ({
          url: p.thumbnail.source,
          title: p.title,
          source: 'wikipedia.org',
          width: p.thumbnail.width,
          height: p.thumbnail.height,
          kind,
          provider: 'wikipedia',
        })),
      maxResults
    )
  } catch {
    return []
  }
}

async function fetchOpenverseImages(query, kind, maxResults, signal) {
  try {
    const clean = query.replace(/\b(logo|official|portrait)\b/gi, '').trim() || query
    const res = await fetch(
      `https://api.openverse.org/v1/images/?q=${encodeURIComponent(clean)}&page_size=${Math.min(6, maxResults + 2)}`,
      { headers: { 'User-Agent': WIKI_UA, Accept: 'application/json' }, signal }
    )
    if (!res.ok) return []
    const data = await res.json().catch(() => ({}))
    return normalizeImageResults(
      (data?.results || []).map((r) => ({
        url: r.url,
        thumbnail: r.thumbnail,
        title: r.title || clean,
        source: r.source || 'openverse.org',
        width: r.width,
        height: r.height,
        kind,
        provider: 'openverse',
      })),
      maxResults
    )
  } catch {
    return []
  }
}

async function fetchGitHubAvatarImages(query, kind, maxResults, signal) {
  try {
    if (kind !== 'logo' && kind !== 'portrait') return []
    const cleaned = query
      .replace(/\b(logo|official|mark|icon|portrait|founder)\b/gi, '')
      .trim()
    if (!cleaned || cleaned.length < 3) return []
    const q = kind === 'logo' ? `${cleaned} type:org` : cleaned
    const res = await fetch(
      `https://api.github.com/search/users?q=${encodeURIComponent(q)}&per_page=2`,
      { headers: { 'User-Agent': WIKI_UA, Accept: 'application/vnd.github+json' }, signal }
    )
    if (!res.ok) return []
    const data = await res.json().catch(() => ({}))
    const normWant = cleaned.toLowerCase().replace(/[^a-z0-9]/g, '')
    const items = (data?.items || []).filter((u) => {
      const login = String(u?.login || '').toLowerCase().replace(/[^a-z0-9]/g, '')
      return login && (normWant.includes(login) || login.includes(normWant.slice(0, 6)))
    })
    return normalizeImageResults(
      items.map((u) => ({
        url: u.avatar_url ? `${u.avatar_url}&s=460` : `https://github.com/${u.login}.png?size=460`,
        title: `${u.login} (${kind === 'logo' ? 'GitHub org mark' : 'GitHub profile'})`,
        source: 'github.com',
        width: 460,
        height: 460,
        kind,
        provider: 'github_avatar',
      })),
      Math.min(2, maxResults)
    )
  } catch {
    return []
  }
}

/**
 * Queries Google/Serper/Brave image APIs when configured, or falls back seamlessly
 * to real web images from GitHub, Wikipedia, Openverse CC, and DuckDuckGo (never AI generated).
 */
export async function searchImages({ query, kind = 'photo', env = {}, maxResults = 4, timeoutMs = 4500 }) {
  const cleanQuery = cleanSnippetText(query, 140)
  if (!cleanQuery) return { provider: 'none', query: '', images: [] }

  const serperKey = readEnv(env, 'SERPER_API_KEY')
  const googleKey = readEnv(env, 'GOOGLE_CSE_API_KEY') || readEnv(env, 'GOOGLE_API_KEY')
  const googleCx = readEnv(env, 'GOOGLE_CSE_CX') || readEnv(env, 'GOOGLE_CX')
  const braveKey = readEnv(env, 'BRAVE_SEARCH_API_KEY')
  const tavilyKey = readEnv(env, 'TAVILY_API_KEY')

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    if (serperKey) {
      const res = await fetch('https://google.serper.dev/images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-API-KEY': serperKey },
        body: JSON.stringify({ q: cleanQuery, num: maxResults }),
        signal: controller.signal,
      })
      if (res.ok) {
        const data = await res.json().catch(() => ({}))
        const images = normalizeImageResults(
          (data?.images || []).map((img) => ({
            url: img.imageUrl,
            thumbnail: img.thumbnailUrl,
            title: img.title,
            source: img.source || img.domain,
            width: img.imageWidth,
            height: img.imageHeight,
            kind,
            provider: 'google_serper',
          })),
          maxResults
        )
        if (images.length > 0) return { provider: 'google_serper', query: cleanQuery, images }
      }
    }

    if (googleKey && googleCx) {
      const url = `https://www.googleapis.com/customsearch/v1?key=${encodeURIComponent(googleKey)}&cx=${encodeURIComponent(googleCx)}&q=${encodeURIComponent(cleanQuery)}&searchType=image&num=${Math.min(10, maxResults)}&safe=active`
      const res = await fetch(url, { signal: controller.signal })
      if (res.ok) {
        const data = await res.json().catch(() => ({}))
        const images = normalizeImageResults(
          (data?.items || []).map((img) => ({
            url: img.link,
            thumbnail: img.image?.thumbnailLink,
            title: img.title,
            source: img.displayLink,
            width: img.image?.width,
            height: img.image?.height,
            kind,
            provider: 'google_cse',
          })),
          maxResults
        )
        if (images.length > 0) return { provider: 'google_cse', query: cleanQuery, images }
      }
    }

    if (braveKey) {
      const res = await fetch(
        `https://api.search.brave.com/res/v1/images/search?q=${encodeURIComponent(cleanQuery)}&count=${maxResults}&safesearch=strict`,
        {
          headers: { Accept: 'application/json', 'X-Subscription-Token': braveKey },
          signal: controller.signal,
        }
      )
      if (res.ok) {
        const data = await res.json().catch(() => ({}))
        const images = normalizeImageResults(
          (data?.results || []).map((img) => ({
            url: img.properties?.url || img.thumbnail?.src,
            thumbnail: img.thumbnail?.src,
            title: img.title,
            source: img.source,
            width: img.properties?.width,
            height: img.properties?.height,
            kind,
            provider: 'brave_images',
          })),
          maxResults
        )
        if (images.length > 0) return { provider: 'brave_images', query: cleanQuery, images }
      }
    }

    if (tavilyKey) {
      const res = await fetch('https://api.tavily.com/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api_key: tavilyKey,
          query: cleanQuery,
          max_results: 3,
          include_images: true,
        }),
        signal: controller.signal,
      })
      if (res.ok) {
        const data = await res.json().catch(() => ({}))
        const images = normalizeImageResults(
          (data?.images || []).map((u) => ({
            url: typeof u === 'string' ? u : u?.url,
            title: cleanQuery,
            kind,
            provider: 'tavily_images',
          })),
          maxResults
        )
        if (images.length > 0) return { provider: 'tavily_images', query: cleanQuery, images }
      }
    }

    // Zero-key cloud-resilient web image cascade:
    // Wikipedia + GitHub avatars (logos/portraits) + Openverse (CC photos) + DuckDuckGo i.js
    const [ddgImages, wikiImages, ghImages, openverseImages] = await Promise.all([
      fetchDuckDuckGoImages(cleanQuery, kind, maxResults, controller.signal),
      fetchWikipediaImages(cleanQuery, kind, Math.min(2, maxResults), controller.signal),
      fetchGitHubAvatarImages(cleanQuery, kind, Math.min(2, maxResults), controller.signal),
      kind === 'photo'
        ? fetchOpenverseImages(cleanQuery, kind, maxResults, controller.signal)
        : Promise.resolve([]),
    ])

    const combined = normalizeImageResults(
      kind === 'logo'
        ? [...wikiImages, ...ghImages, ...ddgImages]
        : kind === 'portrait'
          ? [...ghImages, ...ddgImages, ...wikiImages]
          : [...ddgImages, ...openverseImages, ...wikiImages],
      maxResults
    )
    return {
      provider: combined.length ? combined[0].provider : 'none',
      query: cleanQuery,
      images: combined,
    }
  } catch {
    return { provider: 'none', query: cleanQuery, images: [] }
  } finally {
    clearTimeout(timer)
  }
}
