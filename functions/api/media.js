import { isSafePublicUrl } from '../../shared/search.js'

const MAX_IMAGE_BYTES = 6 * 1024 * 1024
const FETCH_UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'

async function tryFetchImage(url) {
  const safe = isSafePublicUrl(url)
  if (!safe) return null

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 5500)
  try {
    const res = await fetch(safe, {
      method: 'GET',
      headers: {
        'User-Agent': FETCH_UA,
        Accept: 'image/avif,image/webp,image/png,image/jpeg,image/svg+xml,image/*,*/*;q=0.5',
      },
      redirect: 'follow',
      signal: controller.signal,
    })
    if (!res.ok) return null
    const finalSafe = isSafePublicUrl(res.url || safe)
    if (!finalSafe) return null

    const rawType = (res.headers.get('content-type') || '').toLowerCase().split(';')[0].trim()
    if (rawType && !rawType.startsWith('image/')) return null

    const lenHeader = Number(res.headers.get('content-length') || 0)
    if (lenHeader > MAX_IMAGE_BYTES) return null

    const buf = await res.arrayBuffer()
    if (!buf || buf.byteLength === 0 || buf.byteLength > MAX_IMAGE_BYTES) return null

    const contentType = rawType || (/\.svg(\?|$)/i.test(safe) ? 'image/svg+xml' : 'image/png')
    return { buf, contentType }
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url)
  const targetUrl = String(url.searchParams.get('url') || '').trim()
  const fallbackUrl = String(url.searchParams.get('fallback') || '').trim()

  if (!isSafePublicUrl(targetUrl)) {
    return new Response(JSON.stringify({ error: 'Invalid or unsafe image URL' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  let fetched = await tryFetchImage(targetUrl)
  if (!fetched && fallbackUrl && isSafePublicUrl(fallbackUrl)) {
    fetched = await tryFetchImage(fallbackUrl)
  }

  if (!fetched) {
    return new Response(JSON.stringify({ error: 'Could not load upstream image' }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  return new Response(fetched.buf, {
    status: 200,
    headers: {
      'Content-Type': fetched.contentType,
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
