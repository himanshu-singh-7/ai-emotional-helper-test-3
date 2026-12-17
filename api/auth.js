import { handleAuthGet, handleAuthPost } from '../shared/auth-handler.js'

function isHttpsReq(req) {
  const proto = req.headers?.['x-forwarded-proto'] || ''
  return proto.includes('https') || process.env.NODE_ENV === 'production'
}

function sendResult(res, result) {
  if (result.cookie) {
    res.setHeader('Set-Cookie', result.cookie)
  }
  return res.status(result.status).json(result.body)
}

export default async function handler(req, res) {
  const isHttps = isHttpsReq(req)

  if (req.method === 'GET') {
    const result = await handleAuthGet({
      cookieHeader: req.headers?.cookie || '',
      env: process.env,
      isHttps,
    })
    return sendResult(res, result)
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    const result = await handleAuthPost({ body, env: process.env, isHttps })
    return sendResult(res, result)
  } catch (err) {
    console.error('Auth API error:', err?.message || err)
    return res.status(500).json({ error: 'Authentication failed' })
  }
}
