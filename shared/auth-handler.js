import {
  DEFAULT_ADMIN_ACCOUNT,
  authenticateBuiltinAdmin,
  buildClearSessionCookie,
  buildSessionCookie,
  getSessionSecret,
  hashPassword,
  isAuthConfigured,
  isValidEmail,
  isValidLoginIdentifier,
  readAuthUserFromCookieHeader,
  signSessionToken,
  verifyPassword,
} from './auth.js'
import {
  claimDeviceDataForUser,
  createUser,
  findUserByEmail,
  findUserById,
  isTursoConfigured,
} from './db.js'
import { getOAuthProvidersStatus } from './oauth.js'

/**
 * Resolve current session state for GET /api/auth across runtimes.
 */
export async function handleAuthGet({ cookieHeader = '', env = {}, isHttps = true }) {
  const authConfigured = isAuthConfigured(env)
  const tursoConfigured = isTursoConfigured(env)
  const providers = getOAuthProvidersStatus(env)

  const cookieUser = await readAuthUserFromCookieHeader(cookieHeader, env)
  if (!cookieUser) {
    return { status: 200, body: { user: null, authConfigured, tursoConfigured, providers } }
  }

  if (!tursoConfigured || cookieUser.id === DEFAULT_ADMIN_ACCOUNT.id) {
    if (cookieUser.id === DEFAULT_ADMIN_ACCOUNT.id) {
      return {
        status: 200,
        body: {
          user: {
            id: DEFAULT_ADMIN_ACCOUNT.id,
            email: DEFAULT_ADMIN_ACCOUNT.email,
            name: DEFAULT_ADMIN_ACCOUNT.name,
          },
          authConfigured,
          tursoConfigured,
          providers,
        },
      }
    }
    return {
      status: 200,
      body: { user: null, authConfigured, tursoConfigured, providers },
      cookie: buildClearSessionCookie(isHttps),
    }
  }

  const user = await findUserById(env, cookieUser.id)
  if (!user) {
    return {
      status: 200,
      body: { user: null, authConfigured, tursoConfigured, providers },
      cookie: buildClearSessionCookie(isHttps),
    }
  }

  return { status: 200, body: { user, authConfigured, tursoConfigured, providers } }
}

/**
 * Handle login, signup, and logout for POST /api/auth across runtimes.
 */
export async function handleAuthPost({ body, env = {}, isHttps = true }) {
  const action = body?.action

  if (action === 'logout') {
    return {
      status: 200,
      body: { ok: true },
      cookie: buildClearSessionCookie(isHttps),
    }
  }

  const tursoConfigured = isTursoConfigured(env)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  const deviceId = typeof body?.deviceId === 'string' ? body.deviceId.trim() : ''

  if (action === 'login') {
    if (!isValidLoginIdentifier(email)) {
      return { status: 400, body: { error: 'Please enter a valid email or username.' } }
    }
    if (password.length < 6) {
      return { status: 400, body: { error: 'Password must be at least 6 characters.' } }
    }

    if (!tursoConfigured) {
      const adminUser = await authenticateBuiltinAdmin(email, password)
      if (adminUser) {
        const token = await signSessionToken(
          { sub: adminUser.id, email: adminUser.email, name: adminUser.name },
          getSessionSecret(env)
        )
        return {
          status: 200,
          body: { user: adminUser },
          cookie: buildSessionCookie(token, isHttps),
        }
      }
      if (email === DEFAULT_ADMIN_ACCOUNT.email) {
        return { status: 401, body: { error: 'Incorrect email/username or password.' } }
      }
      return { status: 500, body: { error: 'Turso database is not configured on the server.' } }
    }

    const existing = await findUserByEmail(env, email)
    if (!existing) {
      const builtinAdmin = await authenticateBuiltinAdmin(email, password)
      if (builtinAdmin) {
        if (deviceId) {
          await claimDeviceDataForUser(env, { userId: builtinAdmin.id, deviceId })
        }
        const token = await signSessionToken(
          { sub: builtinAdmin.id, email: builtinAdmin.email, name: builtinAdmin.name },
          getSessionSecret(env)
        )
        return {
          status: 200,
          body: { user: builtinAdmin },
          cookie: buildSessionCookie(token, isHttps),
        }
      }
      return { status: 401, body: { error: 'Incorrect email/username or password.' } }
    }
    if (!existing.passwordHash) {
      return {
        status: 401,
        body: {
          error: 'This account uses Google or Microsoft sign-in. Use one of those buttons above.',
        },
      }
    }
    const ok = await verifyPassword(password, existing.passwordHash)
    if (!ok) {
      return { status: 401, body: { error: 'Incorrect email/username or password.' } }
    }

    if (deviceId) {
      await claimDeviceDataForUser(env, { userId: existing.id, deviceId })
    }

    const user = { id: existing.id, email: existing.email, name: existing.name }
    const token = await signSessionToken(
      { sub: user.id, email: user.email, name: user.name },
      getSessionSecret(env)
    )
    return {
      status: 200,
      body: { user },
      cookie: buildSessionCookie(token, isHttps),
    }
  }

  if (action === 'signup') {
    if (!tursoConfigured) {
      return { status: 500, body: { error: 'Turso database is not configured on the server.' } }
    }
    if (!isValidEmail(email)) {
      return { status: 400, body: { error: 'Please enter a valid email address.' } }
    }
    if (password.length < 6) {
      return { status: 400, body: { error: 'Password must be at least 6 characters.' } }
    }

    const name = typeof body?.name === 'string' ? body.name.trim() : ''
    if (name.length < 2) {
      return { status: 400, body: { error: 'Please enter your name (at least 2 characters).' } }
    }
    const existing = await findUserByEmail(env, email)
    if (existing) {
      return {
        status: 409,
        body: { error: 'An account with this email already exists. Try logging in.' },
      }
    }

    const passwordHash = await hashPassword(password)
    const user = await createUser(env, { email, name, passwordHash })
    if (deviceId) {
      await claimDeviceDataForUser(env, { userId: user.id, deviceId })
    }

    const token = await signSessionToken(
      { sub: user.id, email: user.email, name: user.name },
      getSessionSecret(env)
    )
    return {
      status: 200,
      body: { user },
      cookie: buildSessionCookie(token, isHttps),
    }
  }

  return { status: 400, body: { error: 'Unknown auth action' } }
}
