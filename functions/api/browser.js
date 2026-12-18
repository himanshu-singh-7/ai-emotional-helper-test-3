import {
  chooseBrowserActionWithDecisions,
  fetchAndReadWebPage,
  runInteractiveBrowserSession,
} from '../../shared/browserAgent.js'
import { extractUrlsFromTurn } from '../../shared/plugins.js'
import { searchImages, searchWeb } from '../../shared/search.js'

export async function onRequestPost(context) {
  try {
    const body = await context.request.json().catch(() => ({}))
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
        env: context.env,
      })
      return new Response(JSON.stringify({ ok: true, artifact }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    if (goal && elements.length > 0 && !body.navigate && !body.mode) {
      const step = await chooseBrowserActionWithDecisions({
        goal,
        pageUrl: url,
        elements,
        env: context.env,
      })
      return new Response(JSON.stringify({ ok: true, step }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const [page, web, imgs] = await Promise.all([
      url ? fetchAndReadWebPage(url, { env: context.env }) : Promise.resolve(null),
      query ? searchWeb({ query, env: context.env, maxResults: 4 }) : Promise.resolve({ results: [] }),
      query
        ? searchImages({ query, kind, env: context.env, maxResults: 6 })
        : Promise.resolve({ provider: 'none', images: [] }),
    ])

    return new Response(
      JSON.stringify({
        ok: true,
        page,
        results: web.results || [],
        images: imgs.images?.length ? imgs.images : page?.images || [],
        provider: imgs.provider || web.provider || 'browser_reader',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )
  } catch {
    return new Response(JSON.stringify({ error: 'Browser reader request failed' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
