import { handleAuthGet, handleAuthPost } from '../../shared/auth-handler.js'

function json(payload, status, cookieHeader) {
  const headers = { 'Content-Type': 'application/json' }
  if (cookieHeader) headers['Set-Cookie'] = cookieHeader
  return new Response(JSON.stringify(payload), { status, headers })
}

export async function onRequestGet(context) {
  const isHttps = context.request.url.startsWith('https://')
  const result = await handleAuthGet({
    cookieHeader: context.request.headers.get('cookie') || '',
    env: context.env,
    isHttps,
  })
  return json(result.body, result.status, result.cookie)
}

export async function onRequestPost(context) {
  const isHttps = context.request.url.startsWith('https://')
  try {
    const body = await context.request.json()
    const result = await handleAuthPost({ body, env: context.env, isHttps })
    return json(result.body, result.status, result.cookie)
  } catch (err) {
    console.error('Auth error:', err?.message || err)
    return json({ error: 'Authentication failed' }, 500)
  }
}
