import { isSafePublicUrl } from '../shared/search.js'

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

    const arrBuf = await res.arrayBuffer()
    if (!arrBuf || arrBuf.byteLength === 0 || arrBuf.byteLength > MAX_IMAGE_BYTES) return null

    const buffer = Buffer.from(arrBuf)
    const contentType = rawType || (/\.svg(\?|$)/i.test(safe) ? 'image/svg+xml' : 'image/png')
    return { buffer, contentType }
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const targetUrl = String(req.query?.url || '').trim()
  const fallbackUrl = String(req.query?.fallback || '').trim()
  if (!isSafePublicUrl(targetUrl)) {
    return res.status(400).json({ error: 'Invalid or unsafe image URL' })
  }

  let fetched = await tryFetchImage(targetUrl)
  if (!fetched && fallbackUrl && isSafePublicUrl(fallbackUrl)) {
    fetched = await tryFetchImage(fallbackUrl)
  }

  if (!fetched) {
    return res.status(502).json({ error: 'Could not load upstream image' })
  }

  res.setHeader('Content-Type', fetched.contentType)
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  if (typeof res.send === 'function') {
    return res.status(200).send(fetched.buffer)
  }
  res.statusCode = 200
  return res.end(fetched.buffer)
}
