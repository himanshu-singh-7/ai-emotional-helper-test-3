import {
  buildClearSessionCookie,
  buildSessionCookie,
  getAuthSecret,
  hashPassword,
  isAuthConfigured,
  readAuthUserFromCookieHeader,
  signSessionToken,
  verifyPassword,
} from '../shared/auth.js'
import {
  claimDeviceDataForUser,
  createUser,
  findUserByEmail,
  findUserById,
  isTursoConfigured,
} from '../shared/db.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function isHttpsReq(req) {
  const proto = req.headers?.['x-forwarded-proto'] || ''
  return proto.includes('https') || process.env.NODE_ENV === 'production'
}

export default async function handler(req, res) {
  const authConfigured = isAuthConfigured(process.env)
  const tursoConfigured = isTursoConfigured(process.env)

  if (req.method === 'GET') {
    if (!authConfigured || !tursoConfigured) {
      return res.status(200).json({ user: null, authConfigured, tursoConfigured })
    }
    const cookieUser = await readAuthUserFromCookieHeader(req.headers?.cookie || '', process.env)
    if (!cookieUser) {
      return res.status(200).json({ user: null, authConfigured, tursoConfigured })
    }
    const user = await findUserById(process.env, cookieUser.id)
    if (!user) {
      res.setHeader('Set-Cookie', buildClearSessionCookie(isHttpsReq(req)))
      return res.status(200).json({ user: null, authConfigured, tursoConfigured })
    }
    return res.status(200).json({ user, authConfigured, tursoConfigured })
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    const action = body?.action

    if (action === 'logout') {
      res.setHeader('Set-Cookie', buildClearSessionCookie(isHttpsReq(req)))
      return res.status(200).json({ ok: true })
    }

    if (!tursoConfigured) {
      return res.status(500).json({ error: 'Turso database is not configured on the server.' })
    }
    if (!authConfigured) {
      return res.status(500).json({ error: 'AUTH_SECRET (16+ chars) is not configured on the server.' })
    }

    const secret = getAuthSecret(process.env)
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body?.password === 'string' ? body.password : ''
    const deviceId = typeof body?.deviceId === 'string' ? body.deviceId.trim() : ''

    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' })
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' })
    }

    if (action === 'signup') {
      const name = typeof body?.name === 'string' ? body.name.trim() : ''
      if (name.length < 2) {
        return res.status(400).json({ error: 'Please enter your name (at least 2 characters).' })
      }
      const existing = await findUserByEmail(process.env, email)
      if (existing) {
        return res.status(409).json({ error: 'An account with this email already exists. Try logging in.' })
      }

      const passwordHash = await hashPassword(password)
      const user = await createUser(process.env, { email, name, passwordHash })
      if (deviceId) {
        await claimDeviceDataForUser(process.env, { userId: user.id, deviceId })
      }

      const token = await signSessionToken(
        { sub: user.id, email: user.email, name: user.name },
        secret
      )
      res.setHeader('Set-Cookie', buildSessionCookie(token, isHttpsReq(req)))
      return res.status(200).json({ user })
    }

    if (action === 'login') {
      const existing = await findUserByEmail(process.env, email)
      if (!existing) {
        return res.status(401).json({ error: 'Incorrect email or password.' })
      }
      const ok = await verifyPassword(password, existing.passwordHash)
      if (!ok) {
        return res.status(401).json({ error: 'Incorrect email or password.' })
      }

      if (deviceId) {
        await claimDeviceDataForUser(process.env, { userId: existing.id, deviceId })
      }

      const user = { id: existing.id, email: existing.email, name: existing.name }
      const token = await signSessionToken(
        { sub: user.id, email: user.email, name: user.name },
        secret
      )
      res.setHeader('Set-Cookie', buildSessionCookie(token, isHttpsReq(req)))
      return res.status(200).json({ user })
    }

    return res.status(400).json({ error: 'Unknown auth action' })
  } catch (err) {
    console.error('Auth API error:', err?.message || err)
    return res.status(500).json({ error: 'Authentication failed' })
  }
}
