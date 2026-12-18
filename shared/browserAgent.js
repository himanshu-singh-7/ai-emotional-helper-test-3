import {
  cleanSnippetText,
  isSafePublicUrl,
  normalizeImageResults,
  searchImages,
} from './search.js'
import { extractUrlsFromTurn } from './plugins.js'
import { callSystemOne } from './clef.js'

const READER_UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'

const STRIP_BOILERPLATE_RE =
  /<(script|style|noscript|svg|iframe|nav|footer|aside|header)[^>]*>[\s\S]*?<\/\1>/gi

function decodeEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
}

function resolvePageUrl(baseUrl, candidate) {
  const cleaned = decodeEntities(String(candidate || '').trim())
  if (!cleaned || /^data:/i.test(cleaned) || /^javascript:/i.test(cleaned)) return ''
  try {
    const abs = new URL(cleaned, baseUrl).toString()
    // Unwrap Next.js image proxy into original high-res asset if pointing to same site
    const u = new URL(abs)
    if (u.pathname.endsWith('/_next/image') && u.searchParams.get('url')) {
      const inner = u.searchParams.get('url')
      const resolvedInner = new URL(inner, u.origin).toString()
      const safeInner = isSafePublicUrl(resolvedInner)
      if (safeInner) return safeInner
    }
    return isSafePublicUrl(abs)
  } catch {
    return ''
  }
}

function extractMetaTag(html, attrName, attrVal) {
  const re = new RegExp(
    `<meta[^>]+${attrName}=["']${attrVal}["'][^>]+content=["']([^"']+)["'][^>]*>|<meta[^>]+content=["']([^"']+)["'][^>]+${attrName}=["']${attrVal}["'][^>]*>`,
    'i'
  )
  const m = html.match(re)
  return decodeEntities((m?.[1] || m?.[2] || '').trim())
}

function extractPageImages(html, pageUrl, pageTitle) {
  const found = []
  let domain = ''
  try {
    domain = new URL(pageUrl).hostname.replace(/^www\./, '')
  } catch {
    domain = ''
  }

  const ogImg = resolvePageUrl(pageUrl, extractMetaTag(html, 'property', 'og:image'))
  if (ogImg) {
    found.push({
      url: ogImg,
      title: pageTitle || `${domain} preview`,
      source: domain,
      kind: 'photo',
      provider: 'page_og',
    })
  }

  const twImg = resolvePageUrl(
    pageUrl,
    extractMetaTag(html, 'name', 'twitter:image') || extractMetaTag(html, 'property', 'twitter:image')
  )
  if (twImg && twImg !== ogImg) {
    found.push({
      url: twImg,
      title: pageTitle || `${domain} featured image`,
      source: domain,
      kind: 'photo',
      provider: 'page_og',
    })
  }

  // Extract inline images, prioritizing logos & meaningful alt text
  for (const match of html.matchAll(/<img\b([^>]+)>/gi)) {
    const attrs = match[1]
    const src = attrs.match(/\bsrc=["']([^"']+)["']/i)?.[1]
    const alt = decodeEntities(attrs.match(/\balt=["']([^"']*)["']/i)?.[1] || '')
    const abs = resolvePageUrl(pageUrl, src)
    if (!abs) continue
    if (/logo|brand|mark|flag|emblem|wordmark/i.test(`${abs} ${alt} ${attrs}`)) {
      found.unshift({
        url: abs,
        title: cleanSnippetText(alt || `${domain} logo`, 80),
        source: domain,
        kind: 'logo',
        provider: 'page_img',
      })
    } else if (/avatar|founder|team|portrait|speaker/i.test(`${abs} ${alt} ${attrs}`)) {
      found.push({
        url: abs,
        title: cleanSnippetText(alt || `${domain} portrait`, 80),
        source: domain,
        kind: 'portrait',
        provider: 'page_img',
      })
    } else if (!/\b(pixel|spacer|tracking|icon-16|badge-small)\b/i.test(abs)) {
      found.push({
        url: abs,
        title: cleanSnippetText(alt || pageTitle || domain, 80),
        source: domain,
        kind: 'photo',
        provider: 'page_img',
      })
    }
    if (found.length >= 10) break
  }

  // Apple touch / high-res icon fallback
  const touchIcon = html.match(
    /<link[^>]+rel=["'][^"']*apple-touch-icon[^"']*["'][^>]+href=["']([^"']+)["']/i
  )?.[1]
  const absIcon = resolvePageUrl(pageUrl, touchIcon)
  if (absIcon) {
    found.push({
      url: absIcon,
      title: `${domain} icon`,
      source: domain,
      kind: 'logo',
      provider: 'page_icon',
    })
  }

  return normalizeImageResults(found, 6)
}

function extractReadableText(html) {
  const mainBlock =
    html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1] ||
    html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ||
    html

  const stripped = mainBlock.replace(STRIP_BOILERPLATE_RE, ' ')
  const paragraphs = []
  for (const m of stripped.matchAll(/<(h1|h2|h3|p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const clean = cleanSnippetText(decodeEntities(m[2]), 260)
    if (clean.length >= 24) paragraphs.push(clean)
    if (paragraphs.join(' ').length >= 1350) break
  }

  if (paragraphs.length > 0) {
    return paragraphs.join(' ').slice(0, 1400)
  }
  return cleanSnippetText(decodeEntities(stripped), 1200)
}

export async function fetchAndReadWebPage(rawUrl, { timeoutMs = 3400 } = {}) {
  const url = isSafePublicUrl(rawUrl)
  if (!url) return null

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': READER_UA,
        Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9',
      },
      redirect: 'follow',
      signal: controller.signal,
    })
    if (!res.ok) return null
    const finalUrl = isSafePublicUrl(res.url || url) || url
    const contentType = (res.headers.get('content-type') || '').toLowerCase()
    if (!contentType.includes('text/html') && !contentType.includes('text/plain') && !contentType.includes('markdown')) {
      return null
    }

    const rawText = await res.text()
    const html = rawText.slice(0, 260_000)

    if (contentType.includes('text/plain') || contentType.includes('markdown')) {
      return {
        url: finalUrl,
        siteName: new URL(finalUrl).hostname.replace(/^www\./, ''),
        title: finalUrl,
        description: '',
        excerpt: cleanSnippetText(html, 1300),
        images: [],
      }
    }

    const rawTitle = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || ''
    const ogTitle = extractMetaTag(html, 'property', 'og:title')
    const title = cleanSnippetText(decodeEntities(ogTitle || rawTitle), 120) || finalUrl
    const siteName =
      cleanSnippetText(extractMetaTag(html, 'property', 'og:site_name'), 60) ||
      new URL(finalUrl).hostname.replace(/^www\./, '')
    const description = cleanSnippetText(
      extractMetaTag(html, 'property', 'og:description') ||
        extractMetaTag(html, 'name', 'description'),
      260
    )
    const excerpt = extractReadableText(html)
    const images = extractPageImages(html, finalUrl, title)

    return {
      url: finalUrl,
      siteName,
      title,
      description,
      excerpt: excerpt || description,
      images,
    }
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

const CANVAS_NOISE_RE =
  /\b(please|can you|could you|make|create|build|generate|code|program|render|animate|produce|write|design|explain|teach|show|visualize|using|real|google|images?|photos?|pictures?|logos?|icons?|programmatical|programmatic|explainer|animated|video|presentation|slides?|slide deck|deck|about|on|for|of|the|a|an|with|and|its|their)\b/gi

function extractProperEntities(text) {
  const cleaned = String(text || '').replace(/https?:\/\/\S+/g, ' ')
  const matches = cleaned.match(/\b([A-Z][a-zA-Z0-9.-]{1,}(?:\s+[A-Z][a-zA-Z0-9.-]{1,}){0,2})\b/g) || []
  const skip = new Set(['Make', 'Create', 'Build', 'Explain', 'Show', 'Write', 'Please', 'Video', 'Presentation', 'Slide', 'Slides', 'Canvas'])
  const out = []
  for (const m of matches) {
    const trimmed = m.trim()
    if (!trimmed || skip.has(trimmed)) continue
    if (!out.some((x) => x.toLowerCase() === trimmed.toLowerCase())) {
      out.push(trimmed)
    }
  }
  return out.slice(0, 4)
}

function cleanSubjectPhrase(raw) {
  return String(raw || '')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(CANVAS_NOISE_RE, ' ')
    .replace(/[^\w\s.-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 90)
}

/**
 * Splits a presentation/video prompt into multi-angle real image queries
 * (brand logo, featured people/portraits, core concept & event photography).
 */
export function deriveVisualImageQueries({ userText = '', searchQuery = '', wantCanvas = 'none' }) {
  const baseText = `${userText} ${searchQuery}`.trim()
  if (!baseText || wantCanvas === 'none') return []

  const entities = extractProperEntities(userText)
  const coreTopic = cleanSubjectPhrase(searchQuery || userText) || entities[0] || ''
  const primary = entities[0] || coreTopic
  if (!primary) return []

  const queries = []
  // 1. Logo / official brand mark for org/product/institution topics
  queries.push({ query: `${primary} logo`, kind: 'logo' })

  // 2. Named secondary people/subtopics explicitly mentioned (e.g. "Zach Latta")
  for (const ent of entities.slice(1, 3)) {
    queries.push({
      query: ent.toLowerCase().includes(primary.toLowerCase()) ? ent : `${ent} ${primary}`,
      kind: 'portrait',
    })
  }

  // 3. Broad visual photography of the primary subject so image density grows across scenes
  if (queries.length < 3) {
    queries.push({ query: `${primary} founders OR overview OR workshop`, kind: 'photo' })
  }
  queries.push({ query: coreTopic || primary, kind: 'photo' })

  // Deduplicate by lowercase query
  const seen = new Set()
  return queries.filter((q) => {
    const key = q.query.toLowerCase().trim()
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  }).slice(0, 3)
}

async function discoverOfficialUrls(topic, timeoutMs = 2800) {
  if (!topic) return []
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  const urls = []
  try {
    const [ddgRes, wikiOpenRes] = await Promise.all([
      fetch(`https://api.duckduckgo.com/?q=${encodeURIComponent(topic)}&format=json&no_html=1`, {
        headers: { 'User-Agent': 'OcitaCompanion/1.0' },
        signal: controller.signal,
      }).catch(() => null),
      fetch(
        `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(topic)}&limit=2&format=json`,
        { headers: { 'User-Agent': 'OcitaCompanion/1.0' }, signal: controller.signal }
      ).catch(() => null),
    ])

    if (ddgRes?.ok) {
      const ddg = await ddgRes.json().catch(() => null)
      for (const r of ddg?.Results || []) {
        if (r?.FirstURL && isSafePublicUrl(r.FirstURL)) urls.push(r.FirstURL)
      }
      if (ddg?.AbstractURL && isSafePublicUrl(ddg.AbstractURL) && urls.length < 2) {
        urls.push(ddg.AbstractURL)
      }
    }

    if (wikiOpenRes?.ok) {
      const openData = await wikiOpenRes.json().catch(() => null)
      const wikiUrl = openData?.[3]?.[0]
      if (wikiUrl && isSafePublicUrl(wikiUrl) && !urls.includes(wikiUrl)) {
        urls.push(wikiUrl)
      }
    }
    return [...new Set(urls)].slice(0, 2)
  } catch {
    return urls
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Coordinates live page reading + Google/web image discovery without blocking chat reliability.
 */
export async function runBrowserReaderAgent({
  messages = [],
  wantCanvas = 'none',
  searchQuery = '',
  searchResults = [],
  env = {},
  plugins = {},
  crisis = false,
}) {
  if (crisis || plugins?.browser === false) {
    return { enabled: false, pages: [], images: [], providers: [] }
  }

  const lastUser = [...(messages || [])].reverse().find((m) => m.role === 'user')?.content || ''
  const userUrls = extractUrlsFromTurn(messages)
  const needsRichMedia = wantCanvas === 'video' || wantCanvas === 'presentation'

  if (!userUrls.length && !needsRichMedia && !searchResults.length) {
    return { enabled: false, pages: [], images: [], providers: [] }
  }

  const imageQueries = needsRichMedia
    ? deriveVisualImageQueries({ userText: lastUser, searchQuery, wantCanvas })
    : []

  // Collect URLs to read: explicit user URLs first, then official homepage + top search links
  const candidateUrls = [...userUrls]
  for (const r of searchResults || []) {
    if (r?.url && !candidateUrls.includes(r.url)) candidateUrls.push(r.url)
  }

  const hasNonWikiCandidate = candidateUrls.some((u) => !/wikipedia\.org/i.test(u))
  if (!hasNonWikiCandidate && needsRichMedia) {
    const primaryTopic = extractProperEntities(lastUser)[0] || cleanSubjectPhrase(searchQuery || lastUser)
    const discovered = await discoverOfficialUrls(primaryTopic)
    for (const u of [...discovered].reverse()) {
      if (!candidateUrls.includes(u)) candidateUrls.unshift(u)
    }
  }

  const urlsToRead = candidateUrls.slice(0, 2)

  const [pagesRaw, imageBatches] = await Promise.all([
    Promise.all(urlsToRead.map((u) => fetchAndReadWebPage(u, { timeoutMs: 3400 }))),
    Promise.all(
      imageQueries.map((q) =>
        searchImages({ query: q.query, kind: q.kind, env, maxResults: 3, timeoutMs: 4000 })
      )
    ),
  ])

  const pages = pagesRaw.filter(Boolean)
  const pageImages = pages.flatMap((p) => p.images || [])
  const searchedImages = imageBatches.flatMap((b) => b.images || [])

  // Merge: prioritize logo(s) first, then portraits, then page/search photos, deduplicated up to 8 assets
  const combinedRaw = [
    ...pageImages.filter((i) => i.kind === 'logo'),
    ...searchedImages.filter((i) => i.kind === 'logo'),
    ...searchedImages.filter((i) => i.kind === 'portrait'),
    ...pageImages.filter((i) => i.kind !== 'logo'),
    ...searchedImages.filter((i) => i.kind !== 'logo' && i.kind !== 'portrait'),
  ]

  const images = normalizeImageResults(combinedRaw, 8).map((img, idx) => ({
    id: `img${idx + 1}`,
    ...img,
  }))

  const providers = [...new Set(images.map((i) => i.provider).filter(Boolean))]

  return {
    enabled: true,
    pages: pages.map((p) => ({
      url: p.url,
      siteName: p.siteName,
      title: p.title,
      excerpt: p.excerpt,
      imageCount: p.images?.length || 0,
    })),
    images,
    providers,
  }
}

/**
 * Single-pass Gemini Decision 1/2 (or Clef) browser action router:
 * ranks up to 12 interactive DOM elements cleanly with zero text output tokens
 * so interactive Playwright / Cloudflare Browser Run steps stay sub-250ms.
 */
export async function chooseBrowserActionWithDecisions({
  goal,
  pageUrl = '',
  elements = [],
  env = {},
} = {}) {
  const cleanGoal = cleanSnippetText(goal, 240)
  const list = Array.isArray(elements) ? elements.slice(0, 12) : []
  if (!cleanGoal || !list.length) return { action: 'done', index: -1, source: 'none' }

  const elementMap = {}
  const lines = list.map((el, i) => {
    const id = `el_${i}`
    const label = cleanSnippetText(el.label || el.text || el.ariaLabel || el.tag || `Element ${i}`, 90)
    elementMap[id] = `${el.tag || 'button'}: ${label}`
    return `[${id}] <${el.tag || 'button'}> "${label}"`
  })
  elementMap.finish = 'Goal is already satisfied on the current page'

  const state = `Browser goal: ${cleanGoal}\nURL: ${pageUrl || 'unknown'}\nInteractive elements:\n${lines.join('\n')}`
  const questions = {
    nextAction: {
      type: 'choice',
      instructions: 'Pick the single best element id to click/interact with next, or finish.',
      criteria: elementMap,
    },
    needsScroll: {
      type: 'noul',
      instructions: 'Is the target likely below the current fold and requiring a scroll first?',
      criteria: { true: 'Scroll down needed', false: 'Visible on screen' },
    },
  }

  const answers = await callSystemOne({
    state,
    questions,
    env,
    timeoutMs: 2200,
    prefer: 'gemini',
    geminiModels: ['gemini-decision-1', 'gemini-decision-2'],
  })
  const picked = answers?.nextAction?.choice || answers?.nextAction?.label
  if (picked === 'finish') return { action: 'done', index: -1, source: 'decisions' }
  if (typeof picked === 'string' && picked.startsWith('el_')) {
    const index = Number(picked.slice(3))
    if (Number.isInteger(index) && index >= 0 && index < list.length) {
      return {
        action: answers?.needsScroll?.noul >= 0.7 ? 'scroll_and_click' : 'click',
        index,
        element: list[index],
        source: 'decisions',
      }
    }
  }
  return { action: 'click', index: 0, element: list[0], source: 'heuristic' }
}
