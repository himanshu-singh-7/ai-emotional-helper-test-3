import {
  buildClearSessionCookie,
  buildSessionCookie,
  getAuthSecret,
  hashPassword,
  isAuthConfigured,
  readAuthUserFromCookieHeader,
  signSessionToken,
  verifyPassword,
} from '../../shared/auth.js'
import {
  claimDeviceDataForUser,
  createUser,
  findUserByEmail,
  findUserById,
  isTursoConfigured,
} from '../../shared/db.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function json(payload, status, cookieHeader) {
  const headers = { 'Content-Type': 'application/json' }
  if (cookieHeader) headers['Set-Cookie'] = cookieHeader
  return new Response(JSON.stringify(payload), { status, headers })
}

export async function onRequestGet(context) {
  const authConfigured = isAuthConfigured(context.env)
  const tursoConfigured = isTursoConfigured(context.env)
  const isHttps = context.request.url.startsWith('https://')

  if (!authConfigured || !tursoConfigured) {
    return json({ user: null, authConfigured, tursoConfigured }, 200)
  }

  const cookieUser = await readAuthUserFromCookieHeader(
    context.request.headers.get('cookie') || '',
    context.env
  )
  if (!cookieUser) {
    return json({ user: null, authConfigured, tursoConfigured }, 200)
  }

  const user = await findUserById(context.env, cookieUser.id)
  if (!user) {
    return json({ user: null, authConfigured, tursoConfigured }, 200, buildClearSessionCookie(isHttps))
  }
  return json({ user, authConfigured, tursoConfigured }, 200)
}

export async function onRequestPost(context) {
  const isHttps = context.request.url.startsWith('https://')
  try {
    const body = await context.request.json()
    const action = body?.action

    if (action === 'logout') {
      return json({ ok: true }, 200, buildClearSessionCookie(isHttps))
    }

    if (!isTursoConfigured(context.env)) {
      return json({ error: 'Turso database is not configured on the server.' }, 500)
    }
    if (!isAuthConfigured(context.env)) {
      return json({ error: 'AUTH_SECRET (16+ chars) is not configured on the server.' }, 500)
    }

    const secret = getAuthSecret(context.env)
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body?.password === 'string' ? body.password : ''
    const deviceId = typeof body?.deviceId === 'string' ? body.deviceId.trim() : ''

    if (!EMAIL_RE.test(email)) return json({ error: 'Please enter a valid email address.' }, 400)
    if (password.length < 6) return json({ error: 'Password must be at least 6 characters.' }, 400)

    if (action === 'signup') {
      const name = typeof body?.name === 'string' ? body.name.trim() : ''
      if (name.length < 2) return json({ error: 'Please enter your name.' }, 400)
      const existing = await findUserByEmail(context.env, email)
      if (existing) return json({ error: 'An account with this email already exists.' }, 409)

      const passwordHash = await hashPassword(password)
      const user = await createUser(context.env, { email, name, passwordHash })
      if (deviceId) await claimDeviceDataForUser(context.env, { userId: user.id, deviceId })

      const token = await signSessionToken({ sub: user.id, email: user.email, name: user.name }, secret)
      return json({ user }, 200, buildSessionCookie(token, isHttps))
    }

    if (action === 'login') {
      const existing = await findUserByEmail(context.env, email)
      if (!existing) return json({ error: 'Incorrect email or password.' }, 401)
      const ok = await verifyPassword(password, existing.passwordHash)
      if (!ok) return json({ error: 'Incorrect email or password.' }, 401)
      if (deviceId) await claimDeviceDataForUser(context.env, { userId: existing.id, deviceId })

      const user = { id: existing.id, email: existing.email, name: existing.name }
      const token = await signSessionToken({ sub: user.id, email: user.email, name: user.name }, secret)
      return json({ user }, 200, buildSessionCookie(token, isHttps))
    }

    return json({ error: 'Unknown auth action' }, 400)
  } catch (err) {
    console.error('Auth error:', err?.message || err)
    return json({ error: 'Authentication failed' }, 500)
  }
}
