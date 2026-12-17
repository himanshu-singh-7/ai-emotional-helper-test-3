const COOKIE_NAME = 'ocita_session'
const SESSION_MAX_AGE_SECS = 60 * 60 * 24 * 30 // 30 days
const PBKDF2_ITERATIONS = 100000
const LOCAL_DEV_SESSION_SECRET = 'ocita-local-dev-session-secret-fallback'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const USERNAME_RE = /^[a-z0-9._-]{2,64}$/

export const DEFAULT_ADMIN_ACCOUNT = Object.freeze({
  id: 'usr_admin',
  email: 'admin',
  name: 'Admin',
  passwordHash:
    'pbkdf2$100000$labNaX8WvHVCpl4GfvOp-Q$fydQekOIB_sbwpHUQtawbt0ul1foRCV3M9jX8C8RmSc',
})

const encoder = new TextEncoder()
const decoder = new TextDecoder()

export function isValidEmail(value) {
  return typeof value === 'string' && EMAIL_RE.test(value.trim().toLowerCase())
}

export function isValidLoginIdentifier(value) {
  if (typeof value !== 'string') return false
  const clean = value.trim().toLowerCase()
  return EMAIL_RE.test(clean) || USERNAME_RE.test(clean)
}

function readEnvVar(env, key) {
  return (
    env?.[key] ||
    (typeof process !== 'undefined' ? process.env?.[key] : '') ||
    ''
  ).trim()
}

export function getAuthSecret(env = {}) {
  return readEnvVar(env, 'AUTH_SECRET')
}

function getPrivateServerSecrets(env = {}) {
  return [
    readEnvVar(env, 'AUTH_SECRET'),
    readEnvVar(env, 'TURSO_AUTH_TOKEN'),
    readEnvVar(env, 'NVIDIA_API_KEY'),
    readEnvVar(env, 'AI_API_KEY'),
    readEnvVar(env, 'EXPERIENTIAL_API_KEY'),
    readEnvVar(env, 'GOOGLE_CLIENT_SECRET'),
    readEnvVar(env, 'MICROSOFT_CLIENT_SECRET'),
  ].filter(Boolean)
}

export function isAuthConfigured(env = {}) {
  return getAuthSecret(env).length >= 16 || getPrivateServerSecrets(env).length > 0
}

export function getSessionSecret(env = {}) {
  const configured = getAuthSecret(env)
  if (configured.length >= 16) return configured
  const serverSecrets = getPrivateServerSecrets(env)
  if (serverSecrets.length > 0) {
    return `ocita-server-secret:${serverSecrets.join(':')}`
  }
  return LOCAL_DEV_SESSION_SECRET
}

export async function authenticateBuiltinAdmin(identifier, password) {
  if (typeof identifier !== 'string' || typeof password !== 'string') return null
  if (identifier.trim().toLowerCase() !== DEFAULT_ADMIN_ACCOUNT.email) return null
  const ok = await verifyPassword(password, DEFAULT_ADMIN_ACCOUNT.passwordHash)
  if (!ok) return null
  return {
    id: DEFAULT_ADMIN_ACCOUNT.id,
    email: DEFAULT_ADMIN_ACCOUNT.email,
    name: DEFAULT_ADMIN_ACCOUNT.name,
  }
}

export function toBase64Url(bytes) {
  let binary = ''
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  for (let i = 0; i < arr.length; i++) {
    binary += String.fromCharCode(arr[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function fromBase64Url(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

export async function hashPassword(password) {
  const salt = new Uint8Array(16)
  crypto.getRandomValues(salt)
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  )
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    key,
    256
  )
  return `pbkdf2$${PBKDF2_ITERATIONS}$${toBase64Url(salt)}$${toBase64Url(bits)}`
}

export async function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false
  const parts = storedHash.split('$')
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false

  const iterations = Number(parts[1])
  if (!Number.isFinite(iterations) || iterations < 10000) return false

  const salt = fromBase64Url(parts[2])
  const expected = fromBase64Url(parts[3])

  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  )
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    key,
    256
  )
  const actual = new Uint8Array(bits)
  if (actual.length !== expected.length) return false

  let diff = 0
  for (let i = 0; i < actual.length; i++) {
    diff |= actual[i] ^ expected[i]
  }
  return diff === 0
}

async function importHmacKey(secret) {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  )
}

export async function signSessionToken(payload, secret, ttlSeconds = SESSION_MAX_AGE_SECS) {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds
  const body = toBase64Url(encoder.encode(JSON.stringify({ ...payload, exp })))
  const key = await importHmacKey(secret)
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(body))
  return `${body}.${toBase64Url(sig)}`
}

export async function verifySessionToken(token, secret) {
  if (!token || !secret || typeof token !== 'string') return null
  const dot = token.indexOf('.')
  if (dot <= 0) return null

  const body = token.slice(0, dot)
  const sigB64 = token.slice(dot + 1)

  try {
    const key = await importHmacKey(secret)
    const sigBytes = fromBase64Url(sigB64)
    const valid = await crypto.subtle.verify('HMAC', key, sigBytes, encoder.encode(body))
    if (!valid) return null

    const decoded = JSON.parse(decoder.decode(fromBase64Url(body)))
    if (!decoded?.exp) return null
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null
    return decoded
  } catch {
    return null
  }
}

export function parseCookies(cookieHeader = '') {
  const out = {}
  if (!cookieHeader) return out
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=')
    if (idx <= 0) continue
    const k = part.slice(0, idx).trim()
    const v = part.slice(idx + 1).trim()
    try {
      out[k] = decodeURIComponent(v)
    } catch {
      out[k] = v
    }
  }
  return out
}

export function buildSessionCookie(token, isHttps = true) {
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_MAX_AGE_SECS}`,
  ]
  if (isHttps) parts.push('Secure')
  return parts.join('; ')
}

export function buildClearSessionCookie(isHttps = true) {
  const parts = [
    `${COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ]
  if (isHttps) parts.push('Secure')
  return parts.join('; ')
}

export async function readAuthUserFromCookieHeader(cookieHeader, env = {}) {
  const secret = getSessionSecret(env)
  if (!secret) return null
  const cookies = parseCookies(cookieHeader)
  const token = cookies[COOKIE_NAME]
  if (!token) return null
  const payload = await verifySessionToken(token, secret)
  if (!payload?.sub) return null
  return {
    id: String(payload.sub),
    email: String(payload.email || ''),
    name: String(payload.name || ''),
  }
}
