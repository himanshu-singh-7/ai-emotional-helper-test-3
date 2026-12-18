import {
  chooseBrowserActionWithDecisions,
  fetchAndReadWebPage,
  runInteractiveBrowserSession,
} from '../shared/browserAgent.js'
import { extractUrlsFromTurn } from '../shared/plugins.js'
import { searchImages, searchWeb } from '../shared/search.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}
    const rawUrl = typeof body.url === 'string' ? body.url.trim() : ''
    const url = rawUrl && !/^https?:\/\//i.test(rawUrl) && rawUrl.includes('.') ? `https://${rawUrl}` : rawUrl
    const query = typeof body.query === 'string' ? body.query.trim() : ''
    const kind = typeof body.kind === 'string' ? body.kind : 'photo'
    const goal = typeof body.goal === 'string' ? body.goal.trim() : ''
    const elements = Array.isArray(body.elements) ? body.elements : []

    if (body.navigate === true || (url && body.mode === 'session')) {
      const normalizedUrl = url || extractUrlsFromTurn([{ role: 'user', content: goal }])[0] || ''
      const artifact = await runInteractiveBrowserSession({
        messages: goal ? [{ role: 'user', content: goal }] : [],
        url: normalizedUrl,
        goal,
        env: process.env,
      })
      return res.status(200).json({ ok: true, artifact })
    }

    if (goal && elements.length > 0 && !body.navigate && !body.mode) {
      const step = await chooseBrowserActionWithDecisions({
        goal,
        pageUrl: url,
        elements,
        env: process.env,
      })
      return res.status(200).json({ ok: true, step })
    }

    const [page, web, imgs] = await Promise.all([
      url ? fetchAndReadWebPage(url, { env: process.env }) : Promise.resolve(null),
      query ? searchWeb({ query, env: process.env, maxResults: 4 }) : Promise.resolve({ results: [] }),
      query
        ? searchImages({ query, kind, env: process.env, maxResults: 6 })
        : Promise.resolve({ provider: 'none', images: [] }),
    ])

    return res.status(200).json({
      ok: true,
      page,
      results: web.results || [],
      images: imgs.images?.length ? imgs.images : page?.images || [],
      provider: imgs.provider || web.provider || 'browser_reader',
    })
  } catch {
    return res.status(500).json({ error: 'Browser reader request failed' })
  }
}
