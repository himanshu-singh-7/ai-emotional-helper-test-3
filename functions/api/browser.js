import { chooseBrowserActionWithDecisions, fetchAndReadWebPage } from '../../shared/browserAgent.js'
import { searchImages, searchWeb } from '../../shared/search.js'

export async function onRequestPost(context) {
  try {
    const body = await context.request.json().catch(() => ({}))
    const url = typeof body.url === 'string' ? body.url.trim() : ''
    const query = typeof body.query === 'string' ? body.query.trim() : ''
    const kind = typeof body.kind === 'string' ? body.kind : 'photo'
    const goal = typeof body.goal === 'string' ? body.goal.trim() : ''
    const elements = Array.isArray(body.elements) ? body.elements : []

    if (goal && elements.length > 0) {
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
      url ? fetchAndReadWebPage(url) : Promise.resolve(null),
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
