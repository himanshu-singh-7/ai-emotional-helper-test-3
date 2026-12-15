import {
  fromBase64Url,
  parseCookies,
  signSessionToken,
  toBase64Url,
  verifySessionToken,
} from './auth.js'

const OAUTH_STATE_COOKIE = 'ocita_oauth_state'
const OAUTH_STATE_TTL_SECS = 600 // 10 minutes

const encoder = new TextEncoder()
const decoder = new TextDecoder()

function envVar(env, key) {
  return (
    env?.[key] ||
    (typeof process !== 'undefined' ? process.env?.[key] : '') ||
    ''
  ).trim()
}

export function getGoogleConfig(env = {}) {
  const clientId = envVar(env, 'GOOGLE_CLIENT_ID')
  const clientSecret = envVar(env, 'GOOGLE_CLIENT_SECRET')
  return {
    configured: Boolean(clientId && clientSecret),
    clientId,
    clientSecret,
  }
}

export function getMicrosoftConfig(env = {}) {
  const clientId = envVar(env, 'MICROSOFT_CLIENT_ID')
  const clientSecret = envVar(env, 'MICROSOFT_CLIENT_SECRET')
  const tenantId = envVar(env, 'MICROSOFT_TENANT_ID') || 'common'
  return {
    configured: Boolean(clientId && clientSecret),
    clientId,
    clientSecret,
    tenantId,
  }
}

export function getOAuthProvidersStatus(env = {}) {
  return {
    google: getGoogleConfig(env).configured,
    microsoft: getMicrosoftConfig(env).configured,
  }
}

export function randomBase64Url(byteLength = 32) {
  const bytes = new Uint8Array(byteLength)
  crypto.getRandomValues(bytes)
  return toBase64Url(bytes)
}

export async function sha256Base64Url(text) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(text))
  return toBase64Url(new Uint8Array(digest))
}

export function buildOAuthStateCookie(token, isHttps = true) {
  const parts = [
    `${OAUTH_STATE_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${OAUTH_STATE_TTL_SECS}`,
  ]
  if (isHttps) parts.push('Secure')
  return parts.join('; ')
}

export function buildClearOAuthStateCookie(isHttps = true) {
  const parts = [
    `${OAUTH_STATE_COOKIE}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ]
  if (isHttps) parts.push('Secure')
  return parts.join('; ')
}

export function sanitizeReturnTo(value) {
  if (typeof value !== 'string') return '/#chat'
  const trimmed = value.trim()
  if (trimmed === '/' || trimmed === '/#chat' || trimmed === '#chat') {
    return trimmed === '#chat' ? '/#chat' : trimmed
  }
  return '/#chat'
}

export async function createOAuthAuthorization({
  provider,
  origin,
  deviceId = '',
  returnTo = '/#chat',
  secret,
  env = {},
}) {
  if (provider !== 'google' && provider !== 'microsoft') {
    throw new Error('Unsupported sign-in provider.')
  }

  const redirectUri = `${origin}/api/oauth/callback`
  const stateNonce = randomBase64Url(24)
  const codeVerifier = randomBase64Url(48)
  const codeChallenge = await sha256Base64Url(codeVerifier)

  const signedState = await signSessionToken(
    {
      provider,
      state: stateNonce,
      codeVerifier,
      deviceId: typeof deviceId === 'string' ? deviceId.trim().slice(0, 120) : '',
      returnTo: sanitizeReturnTo(returnTo),
    },
    secret,
    OAUTH_STATE_TTL_SECS
  )

  let authUrl = ''
  if (provider === 'google') {
    const cfg = getGoogleConfig(env)
    if (!cfg.configured) {
      throw new Error('Google sign-in is not configured on the server yet.')
    }
    const params = new URLSearchParams({
      client_id: cfg.clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state: stateNonce,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      prompt: 'select_account',
    })
    authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  } else {
    const cfg = getMicrosoftConfig(env)
    if (!cfg.configured) {
      throw new Error('Microsoft sign-in is not configured on the server yet.')
    }
    const params = new URLSearchParams({
      client_id: cfg.clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      response_mode: 'query',
      scope: 'openid profile email User.Read',
      state: stateNonce,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      prompt: 'select_account',
    })
    authUrl = `https://login.microsoftonline.com/${encodeURIComponent(cfg.tenantId)}/oauth2/v2.0/authorize?${params.toString()}`
  }

  return { authUrl, signedState }
}

export async function verifyOAuthCallbackState({ cookieHeader = '', queryState = '', secret }) {
  if (!queryState || !secret) return null
  const cookies = parseCookies(cookieHeader)
  const token = cookies[OAUTH_STATE_COOKIE]
  if (!token) return null

  const payload = await verifySessionToken(token, secret)
  if (!payload || payload.state !== queryState || !payload.codeVerifier) return null
  if (payload.provider !== 'google' && payload.provider !== 'microsoft') return null
  return payload
}

function decodeJwtPayload(jwt) {
  if (!jwt || typeof jwt !== 'string') return null
  const parts = jwt.split('.')
  if (parts.length < 2) return null
  try {
    return JSON.parse(decoder.decode(fromBase64Url(parts[1])))
  } catch {
    return null
  }
}

export async function exchangeOAuthCodeForProfile({
  provider,
  code,
  codeVerifier,
  origin,
  env = {},
}) {
  const redirectUri = `${origin}/api/oauth/callback`

  if (provider === 'google') {
    const cfg = getGoogleConfig(env)
    if (!cfg.configured) throw new Error('Google sign-in is not configured.')

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        code,
        code_verifier: codeVerifier,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
      }),
    })
    const tokenData = await tokenRes.json().catch(() => ({}))
    if (!tokenRes.ok || !tokenData?.access_token) {
      throw new Error(tokenData?.error_description || 'Google token exchange failed.')
    }

    const userRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    })
    const profile = await userRes.json().catch(() => ({}))
    if (!userRes.ok || !profile?.sub || !profile?.email) {
      throw new Error('Could not read your Google account email.')
    }
    if (profile.email_verified === false) {
      throw new Error('Please verify your Google email address first.')
    }

    return {
      provider: 'google',
      providerUserId: String(profile.sub),
      email: String(profile.email).toLowerCase().trim(),
      name: String(profile.name || profile.given_name || profile.email.split('@')[0]).trim(),
    }
  }

  if (provider === 'microsoft') {
    const cfg = getMicrosoftConfig(env)
    if (!cfg.configured) throw new Error('Microsoft sign-in is not configured.')

    const tokenRes = await fetch(
      `https://login.microsoftonline.com/${encodeURIComponent(cfg.tenantId)}/oauth2/v2.0/token`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: cfg.clientId,
          client_secret: cfg.clientSecret,
          code,
          code_verifier: codeVerifier,
          grant_type: 'authorization_code',
          redirect_uri: redirectUri,
          scope: 'openid profile email User.Read',
        }),
      }
    )
    const tokenData = await tokenRes.json().catch(() => ({}))
    if (!tokenRes.ok || !tokenData?.access_token) {
      throw new Error(tokenData?.error_description || 'Microsoft token exchange failed.')
    }

    const claims = decodeJwtPayload(tokenData.id_token) || {}
    let graph = {}
    const graphRes = await fetch(
      'https://graph.microsoft.com/v1.0/me?$select=id,displayName,mail,userPrincipalName,givenName',
      {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }
    ).catch(() => null)
    if (graphRes?.ok) {
      graph = await graphRes.json().catch(() => ({}))
    }

    const providerUserId = String(claims.oid || claims.sub || graph.id || '').trim()
    const rawEmail = String(
      claims.email || graph.mail || claims.preferred_username || graph.userPrincipalName || ''
    )
      .toLowerCase()
      .trim()

    if (!providerUserId || !rawEmail.includes('@')) {
      throw new Error('Could not read an email address from your Microsoft account.')
    }

    const rawName = String(
      claims.name || graph.displayName || graph.givenName || rawEmail.split('@')[0]
    ).trim()

    return {
      provider: 'microsoft',
      providerUserId,
      email: rawEmail,
      name: rawName,
    }
  }

  throw new Error('Unsupported sign-in provider.')
}
