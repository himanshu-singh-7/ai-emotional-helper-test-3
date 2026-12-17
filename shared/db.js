import { createClient } from '@libsql/client/web'
import { DEFAULT_ADMIN_ACCOUNT } from './auth.js'

let cachedClient = null
let cachedKey = ''
let schemaReadyPromise = null

function getTursoConfig(env = {}) {
  const url = env.TURSO_DATABASE_URL || (typeof process !== 'undefined' ? process.env?.TURSO_DATABASE_URL : '')
  const authToken = env.TURSO_AUTH_TOKEN || (typeof process !== 'undefined' ? process.env?.TURSO_AUTH_TOKEN : '')
  return { url: url?.trim() || '', authToken: authToken?.trim() || '' }
}

export function isTursoConfigured(env = {}) {
  return Boolean(getTursoConfig(env).url)
}

export function ownerKeyFor({ userId, deviceId }) {
  if (userId) return `user:${userId}`
  if (deviceId) return `device:${deviceId}`
  return ''
}

export function getDb(env = {}) {
  const { url, authToken } = getTursoConfig(env)
  if (!url) return null

  const key = `${url}::${authToken}`
  if (!cachedClient || cachedKey !== key) {
    cachedClient = createClient({
      url,
      authToken: authToken || undefined,
    })
    cachedKey = key
    schemaReadyPromise = null
  }
  return cachedClient
}

export async function ensureSchema(db) {
  if (!db) return
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      await db.batch(
        [
          `CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT NOT NULL UNIQUE,
            name TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            created_at INTEGER NOT NULL,
            updated_at INTEGER NOT NULL
          )`,
          `CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)`,
          `CREATE TABLE IF NOT EXISTS oauth_accounts (
            provider TEXT NOT NULL,
            provider_user_id TEXT NOT NULL,
            user_id TEXT NOT NULL,
            email TEXT,
            created_at INTEGER NOT NULL,
            PRIMARY KEY (provider, provider_user_id)
          )`,
          `CREATE INDEX IF NOT EXISTS idx_oauth_user ON oauth_accounts(user_id)`,
          `CREATE TABLE IF NOT EXISTS sessions (
            id TEXT PRIMARY KEY,
            device_id TEXT NOT NULL,
            title TEXT NOT NULL,
            mood TEXT,
            created_at INTEGER NOT NULL,
            updated_at INTEGER NOT NULL
          )`,
          `CREATE INDEX IF NOT EXISTS idx_sessions_device ON sessions(device_id, updated_at DESC)`,
          `CREATE TABLE IF NOT EXISTS messages (
            id TEXT PRIMARY KEY,
            session_id TEXT NOT NULL,
            role TEXT NOT NULL,
            content TEXT NOT NULL,
            mood TEXT,
            options_json TEXT,
            invite_game TEXT,
            invite_breathing INTEGER DEFAULT 0,
            crisis INTEGER DEFAULT 0,
            artifact_json TEXT,
            thinking TEXT,
            created_at INTEGER NOT NULL
          )`,
          `CREATE INDEX IF NOT EXISTS idx_messages_session ON messages(session_id, created_at ASC)`,
          `CREATE TABLE IF NOT EXISTS emotion_events (
            id TEXT PRIMARY KEY,
            session_id TEXT NOT NULL,
            device_id TEXT NOT NULL,
            predicted_mood TEXT NOT NULL,
            anger_score REAL DEFAULT 0,
            approach TEXT,
            source TEXT,
            created_at INTEGER NOT NULL
          )`,
          `CREATE TABLE IF NOT EXISTS game_stats (
            device_id TEXT PRIMARY KEY,
            chess_wins INTEGER DEFAULT 0,
            rps_wins INTEGER DEFAULT 0,
            quiz_wins INTEGER DEFAULT 0,
            updated_at INTEGER NOT NULL
          )`,
          `CREATE TABLE IF NOT EXISTS user_memories (
            id TEXT PRIMARY KEY,
            owner_id TEXT NOT NULL,
            category TEXT NOT NULL,
            memory_key TEXT NOT NULL,
            memory_value TEXT NOT NULL,
            updated_at INTEGER NOT NULL,
            UNIQUE(owner_id, memory_key)
          )`,
          `CREATE INDEX IF NOT EXISTS idx_memories_owner ON user_memories(owner_id, updated_at DESC)`,
        ],
        'write'
      )
      await db
        .execute(`ALTER TABLE messages ADD COLUMN artifact_json TEXT`)
        .catch(() => {
          /* column already exists */
        })
      await db
        .execute(`ALTER TABLE messages ADD COLUMN thinking TEXT`)
        .catch(() => {
          /* column already exists */
        })
      const now = Date.now()
      await db.batch(
        [
          {
            sql: `INSERT OR IGNORE INTO users (id, email, name, password_hash, created_at, updated_at)
                  VALUES (?, ?, ?, ?, ?, ?)`,
            args: [
              DEFAULT_ADMIN_ACCOUNT.id,
              DEFAULT_ADMIN_ACCOUNT.email,
              DEFAULT_ADMIN_ACCOUNT.name,
              DEFAULT_ADMIN_ACCOUNT.passwordHash,
              now,
              now,
            ],
          },
          {
            sql: `INSERT OR IGNORE INTO user_memories (id, owner_id, category, memory_key, memory_value, updated_at)
                  VALUES (?, ?, 'identity', 'preferred_name', ?, ?)`,
            args: [
              'mem_admin_name',
              `user:${DEFAULT_ADMIN_ACCOUNT.id}`,
              DEFAULT_ADMIN_ACCOUNT.name,
              now,
            ],
          },
        ],
        'write'
      )
    })().catch((err) => {
      schemaReadyPromise = null
      throw err
    })
  }
  await schemaReadyPromise
}

function makeId(prefix) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`
}

/* ---------------- Users & Auth ---------------- */

export async function findUserByEmail(env, email) {
  const db = getDb(env)
  if (!db) return null
  await ensureSchema(db)
  const res = await db.execute({
    sql: `SELECT id, email, name, password_hash, created_at FROM users WHERE email = ? LIMIT 1`,
    args: [email.toLowerCase().trim()],
  })
  const row = res.rows[0]
  if (!row) return null
  return {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
    passwordHash: String(row.password_hash),
    createdAt: Number(row.created_at),
  }
}

export async function findUserById(env, userId) {
  const db = getDb(env)
  if (!db || !userId) return null
  await ensureSchema(db)
  const res = await db.execute({
    sql: `SELECT id, email, name, created_at FROM users WHERE id = ? LIMIT 1`,
    args: [userId],
  })
  const row = res.rows[0]
  if (!row) return null
  return {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
    createdAt: Number(row.created_at),
  }
}

export async function createUser(env, { email, name, passwordHash }) {
  const db = getDb(env)
  if (!db) throw new Error('Database not configured')
  await ensureSchema(db)
  const id = makeId('usr')
  const now = Date.now()
  const cleanEmail = email.toLowerCase().trim()
  const cleanName = name.trim().slice(0, 60)

  await db.execute({
    sql: `INSERT INTO users (id, email, name, password_hash, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?)`,
    args: [id, cleanEmail, cleanName, passwordHash, now, now],
  })

  // Seed name memory immediately so Ocita greets and remembers them across all chats
  await db.execute({
    sql: `INSERT INTO user_memories (id, owner_id, category, memory_key, memory_value, updated_at)
          VALUES (?, ?, 'identity', 'preferred_name', ?, ?)
          ON CONFLICT(owner_id, memory_key) DO UPDATE SET
            memory_value = excluded.memory_value,
            updated_at = excluded.updated_at`,
    args: [makeId('mem'), `user:${id}`, cleanName, now],
  })

  return { id, email: cleanEmail, name: cleanName, createdAt: now }
}

export async function findOrCreateOAuthUser(env, { provider, providerUserId, email, name }) {
  const db = getDb(env)
  if (!db) throw new Error('Database not configured')
  await ensureSchema(db)

  const cleanProvider = String(provider || '').trim().toLowerCase()
  const cleanProviderId = String(providerUserId || '').trim()
  const cleanEmail = String(email || '').toLowerCase().trim()
  const cleanName = (String(name || '').trim() || cleanEmail.split('@')[0] || 'Student').slice(0, 60)
  const now = Date.now()

  const existingLink = await db.execute({
    sql: `SELECT user_id FROM oauth_accounts WHERE provider = ? AND provider_user_id = ? LIMIT 1`,
    args: [cleanProvider, cleanProviderId],
  })
  const linkedUserId = existingLink.rows[0]?.user_id
  if (linkedUserId) {
    const user = await findUserById(env, String(linkedUserId))
    if (user) return { user, isNew: false }
  }

  const existingByEmail = cleanEmail ? await findUserByEmail(env, cleanEmail) : null
  if (existingByEmail) {
    await db.execute({
      sql: `INSERT INTO oauth_accounts (provider, provider_user_id, user_id, email, created_at)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(provider, provider_user_id) DO UPDATE SET
              user_id = excluded.user_id,
              email = excluded.email`,
      args: [cleanProvider, cleanProviderId, existingByEmail.id, cleanEmail, now],
    })
    return {
      user: {
        id: existingByEmail.id,
        email: existingByEmail.email,
        name: existingByEmail.name,
        createdAt: existingByEmail.createdAt,
      },
      isNew: false,
    }
  }

  const user = await createUser(env, {
    email: cleanEmail,
    name: cleanName,
    passwordHash: '',
  })

  await db.execute({
    sql: `INSERT INTO oauth_accounts (provider, provider_user_id, user_id, email, created_at)
          VALUES (?, ?, ?, ?, ?)
          ON CONFLICT(provider, provider_user_id) DO UPDATE SET
            user_id = excluded.user_id,
            email = excluded.email`,
    args: [cleanProvider, cleanProviderId, user.id, cleanEmail, now],
  })

  return { user, isNew: true }
}

/**
 * When a guest signs up or logs in on a browser, claim their anonymous device sessions,
 * memories, and game wins under their authenticated user account.
 */
export async function claimDeviceDataForUser(env, { userId, deviceId }) {
  const db = getDb(env)
  if (!db || !userId || !deviceId) return
  try {
    await ensureSchema(db)
    const userOwner = `user:${userId}`
    const guestOwner = `device:${deviceId}`

    await db.execute({
      sql: `UPDATE sessions SET device_id = ? WHERE device_id = ?`,
      args: [userOwner, guestOwner],
    })
    await db.execute({
      sql: `UPDATE emotion_events SET device_id = ? WHERE device_id = ?`,
      args: [userOwner, guestOwner],
    })
    // Also support legacy bare deviceId rows written before prefixing
    await db.execute({
      sql: `UPDATE sessions SET device_id = ? WHERE device_id = ?`,
      args: [userOwner, deviceId],
    })
    await db.execute({
      sql: `UPDATE emotion_events SET device_id = ? WHERE device_id = ?`,
      args: [userOwner, deviceId],
    })

    // Merge guest memories without overwriting user memories with identical keys
    await db.execute({
      sql: `INSERT OR IGNORE INTO user_memories (id, owner_id, category, memory_key, memory_value, updated_at)
            SELECT id || '_u', ?, category, memory_key, memory_value, updated_at
            FROM user_memories
            WHERE owner_id = ?`,
      args: [userOwner, guestOwner],
    })
    await db.execute({
      sql: `DELETE FROM user_memories WHERE owner_id = ?`,
      args: [guestOwner],
    })

    // Merge guest game stats
    const guestStats = await db.execute({
      sql: `SELECT chess_wins, rps_wins, quiz_wins FROM game_stats WHERE device_id IN (?, ?)`,
      args: [guestOwner, deviceId],
    })
    let c = 0
    let r = 0
    let q = 0
    for (const row of guestStats.rows) {
      c += Number(row.chess_wins || 0)
      r += Number(row.rps_wins || 0)
      q += Number(row.quiz_wins || 0)
    }
    if (c || r || q) {
      await db.execute({
        sql: `INSERT INTO game_stats (device_id, chess_wins, rps_wins, quiz_wins, updated_at)
              VALUES (?, ?, ?, ?, ?)
              ON CONFLICT(device_id) DO UPDATE SET
                chess_wins = game_stats.chess_wins + excluded.chess_wins,
                rps_wins = game_stats.rps_wins + excluded.rps_wins,
                quiz_wins = game_stats.quiz_wins + excluded.quiz_wins,
                updated_at = excluded.updated_at`,
        args: [userOwner, c, r, q, Date.now()],
      })
      await db.execute({
        sql: `DELETE FROM game_stats WHERE device_id IN (?, ?)`,
        args: [guestOwner, deviceId],
      })
    }
  } catch (err) {
    console.error('claimDeviceDataForUser error:', err?.message || err)
  }
}

/* ---------------- Cross-Chat Memories ---------------- */

export async function getMemoriesForOwner(env, ownerId) {
  const db = getDb(env)
  if (!db || !ownerId) return []
  try {
    await ensureSchema(db)
    const keys = ownerId.startsWith('device:')
      ? [ownerId, ownerId.slice('device:'.length)]
      : [ownerId]
    const placeholders = keys.map(() => '?').join(',')
    const res = await db.execute({
      sql: `SELECT id, category, memory_key, memory_value, updated_at
            FROM user_memories
            WHERE owner_id IN (${placeholders})
            ORDER BY updated_at DESC
            LIMIT 40`,
      args: keys,
    })
    return res.rows.map((r) => ({
      id: String(r.id),
      category: String(r.category),
      key: String(r.memory_key),
      value: String(r.memory_value),
      updatedAt: Number(r.updated_at),
    }))
  } catch (err) {
    console.error('getMemoriesForOwner error:', err?.message || err)
    return []
  }
}

export async function upsertMemoriesForOwner(env, ownerId, items) {
  const db = getDb(env)
  if (!db || !ownerId || !Array.isArray(items) || !items.length) return false
  try {
    await ensureSchema(db)
    const now = Date.now()
    for (const item of items.slice(0, 8)) {
      const key = String(item.key || '').trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_').slice(0, 48)
      const val = String(item.value || '').trim().slice(0, 240)
      const cat = String(item.category || 'fact').trim().slice(0, 24)
      if (!key || !val) continue

      await db.execute({
        sql: `INSERT INTO user_memories (id, owner_id, category, memory_key, memory_value, updated_at)
              VALUES (?, ?, ?, ?, ?, ?)
              ON CONFLICT(owner_id, memory_key) DO UPDATE SET
                category = excluded.category,
                memory_value = excluded.memory_value,
                updated_at = excluded.updated_at`,
        args: [makeId('mem'), ownerId, cat, key, val, now],
      })
    }
    return true
  } catch (err) {
    console.error('upsertMemoriesForOwner error:', err?.message || err)
    return false
  }
}

export async function deleteMemoryForOwner(env, ownerId, memoryId) {
  const db = getDb(env)
  if (!db || !ownerId || !memoryId) return false
  try {
    await ensureSchema(db)
    await db.execute({
      sql: `DELETE FROM user_memories WHERE id = ? AND owner_id = ?`,
      args: [memoryId, ownerId],
    })
    return true
  } catch (err) {
    console.error('deleteMemoryForOwner error:', err?.message || err)
    return false
  }
}

export async function clearMemoriesForOwner(env, ownerId) {
  const db = getDb(env)
  if (!db || !ownerId) return false
  try {
    await ensureSchema(db)
    await db.execute({
      sql: `DELETE FROM user_memories WHERE owner_id = ?`,
      args: [ownerId],
    })
    return true
  } catch (err) {
    console.error('clearMemoriesForOwner error:', err?.message || err)
    return false
  }
}

export async function getRecentCrossChatContext(env, ownerId, currentSessionId) {
  const db = getDb(env)
  if (!db || !ownerId) return []
  try {
    await ensureSchema(db)
    const keys = ownerId.startsWith('device:')
      ? [ownerId, ownerId.slice('device:'.length)]
      : [ownerId]
    const placeholders = keys.map(() => '?').join(',')

    const sessionRes = await db.execute({
      sql: `SELECT id, title, mood, updated_at
            FROM sessions
            WHERE device_id IN (${placeholders}) AND id != ?
            ORDER BY updated_at DESC
            LIMIT 4`,
      args: [...keys, currentSessionId || ''],
    })

    const out = []
    for (const s of sessionRes.rows) {
      const msgRes = await db.execute({
        sql: `SELECT role, content FROM messages WHERE session_id = ? ORDER BY created_at DESC LIMIT 4`,
        args: [String(s.id)],
      })
      const lines = msgRes.rows
        .reverse()
        .map((m) => `${m.role === 'user' ? 'Student' : 'Ocita'}: ${String(m.content).slice(0, 180)}`)
      if (lines.length) {
        out.push({
          title: String(s.title),
          mood: s.mood ? String(s.mood) : null,
          snippet: lines.join(' | '),
        })
      }
    }
    return out
  } catch (err) {
    console.error('getRecentCrossChatContext error:', err?.message || err)
    return []
  }
}

/* ---------------- Sessions & Messages ---------------- */

export function sessionBelongsToOwner(existingOwner, ownerId) {
  if (!existingOwner || !ownerId) return false
  if (existingOwner === ownerId) return true
  return ownerId.startsWith('device:') && existingOwner === ownerId.slice('device:'.length)
}

export async function syncChatTurn(
  env,
  { ownerId, sessionId, title, userMessage, assistantMessage, prediction }
) {
  const db = getDb(env)
  if (!db || !ownerId || !sessionId) return false

  try {
    await ensureSchema(db)
    const now = Date.now()
    const safeTitle = (title || 'New conversation').slice(0, 80)

    const existing = await db.execute({
      sql: `SELECT device_id FROM sessions WHERE id = ? LIMIT 1`,
      args: [sessionId],
    })
    if (existing.rows.length > 0 && !sessionBelongsToOwner(String(existing.rows[0].device_id), ownerId)) {
      return false
    }

    const legacyDeviceId = ownerId.startsWith('device:') ? ownerId.slice('device:'.length) : ownerId
    await db.execute({
      sql: `INSERT INTO sessions (id, device_id, title, mood, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              title = CASE WHEN sessions.title = 'New conversation' THEN excluded.title ELSE sessions.title END,
              mood = COALESCE(excluded.mood, sessions.mood),
              updated_at = excluded.updated_at
            WHERE sessions.device_id = ? OR sessions.device_id = ?`,
      args: [sessionId, ownerId, safeTitle, prediction?.mood ?? null, now, now, ownerId, legacyDeviceId],
    })

    const verified = await db.execute({
      sql: `SELECT device_id FROM sessions WHERE id = ? LIMIT 1`,
      args: [sessionId],
    })
    if (!verified.rows.length || !sessionBelongsToOwner(String(verified.rows[0].device_id), ownerId)) {
      return false
    }

    if (userMessage?.content) {
      await db.execute({
        sql: `INSERT OR IGNORE INTO messages (id, session_id, role, content, mood, crisis, created_at)
              VALUES (?, ?, 'user', ?, ?, ?, ?)`,
        args: [
          userMessage.id || makeId('msg'),
          sessionId,
          userMessage.content.slice(0, 4000),
          prediction?.mood ?? null,
          userMessage.crisis ? 1 : 0,
          userMessage.at || now,
        ],
      })
    }

    if (assistantMessage?.content) {
      await db.execute({
        sql: `INSERT OR IGNORE INTO messages (
                id, session_id, role, content, mood, options_json, invite_game, invite_breathing, artifact_json, thinking, created_at
              ) VALUES (?, ?, 'assistant', ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          assistantMessage.id || makeId('msg'),
          sessionId,
          assistantMessage.content.slice(0, 8000),
          prediction?.mood ?? null,
          assistantMessage.options?.length ? JSON.stringify(assistantMessage.options) : null,
          assistantMessage.inviteGame && assistantMessage.inviteGame !== 'none'
            ? assistantMessage.inviteGame
            : null,
          assistantMessage.inviteBreathing ? 1 : 0,
          assistantMessage.artifact ? JSON.stringify(assistantMessage.artifact).slice(0, 120000) : null,
          assistantMessage.thinking ? String(assistantMessage.thinking).slice(0, 12000) : null,
          assistantMessage.at || now + 1,
        ],
      })
    }

    if (prediction?.mood) {
      await db.execute({
        sql: `INSERT INTO emotion_events (id, session_id, device_id, predicted_mood, anger_score, approach, source, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          makeId('emo'),
          sessionId,
          ownerId,
          prediction.mood,
          Number(prediction.angerScore ?? 0),
          prediction.approach || 'steady',
          prediction.source || 'heuristic',
          now,
        ],
      })
    }

    return true
  } catch (err) {
    console.error('Turso syncChatTurn error:', err?.message || err)
    return false
  }
}

export async function getSessionsForOwner(env, ownerId) {
  const db = getDb(env)
  if (!db || !ownerId) return { enabled: false, sessions: [], gameStats: null, memories: [] }

  await ensureSchema(db)
  const keys = ownerId.startsWith('device:')
    ? [ownerId, ownerId.slice('device:'.length)]
    : [ownerId]
  const placeholders = keys.map(() => '?').join(',')

  const sessionRows = await db.execute({
    sql: `SELECT id, title, mood, created_at, updated_at
          FROM sessions
          WHERE device_id IN (${placeholders})
          ORDER BY updated_at DESC
          LIMIT 60`,
    args: keys,
  })

  const messageRows = await db.execute({
    sql: `SELECT m.id, m.session_id, m.role, m.content, m.mood, m.options_json, m.invite_game, m.invite_breathing, m.crisis, m.artifact_json, m.thinking, m.created_at
          FROM messages m
          INNER JOIN sessions s ON s.id = m.session_id
          WHERE s.device_id IN (${placeholders})
          ORDER BY m.created_at ASC`,
    args: keys,
  })

  const statsRow = await db.execute({
    sql: `SELECT chess_wins, rps_wins, quiz_wins FROM game_stats WHERE device_id IN (${placeholders})`,
    args: keys,
  })

  const memories = await getMemoriesForOwner(env, ownerId)

  const msgsBySession = new Map()
  for (const row of messageRows.rows) {
    const sid = String(row.session_id)
    if (!msgsBySession.has(sid)) msgsBySession.set(sid, [])
    let options
    if (row.options_json) {
      try {
        const parsed = JSON.parse(String(row.options_json))
        if (Array.isArray(parsed)) options = parsed
      } catch {
        /* ignore malformed options */
      }
    }
    let artifact
    if (row.artifact_json) {
      try {
        const parsed = JSON.parse(String(row.artifact_json))
        if (parsed && typeof parsed === 'object') artifact = parsed
      } catch {
        /* ignore malformed artifact */
      }
    }
    msgsBySession.get(sid).push({
      id: String(row.id),
      role: row.role === 'user' ? 'user' : 'assistant',
      content: String(row.content),
      at: Number(row.created_at),
      mood: row.mood ? String(row.mood) : null,
      crisis: Boolean(row.crisis),
      options,
      inviteGame: row.invite_game ? String(row.invite_game) : undefined,
      inviteBreathing: Boolean(row.invite_breathing),
      artifact,
      thinking: row.thinking ? String(row.thinking) : undefined,
    })
  }

  const sessions = sessionRows.rows.map((s) => ({
    id: String(s.id),
    title: String(s.title),
    mood: s.mood ? String(s.mood) : null,
    createdAt: Number(s.created_at),
    updatedAt: Number(s.updated_at),
    messages: msgsBySession.get(String(s.id)) || [],
    safetyAcknowledged: false,
  }))

  let chessWins = 0
  let rpsWins = 0
  let quizWins = 0
  for (const row of statsRow.rows) {
    chessWins += Number(row.chess_wins || 0)
    rpsWins += Number(row.rps_wins || 0)
    quizWins += Number(row.quiz_wins || 0)
  }

  return {
    enabled: true,
    sessions,
    gameStats: { chessWins, rpsWins, quizWins },
    memories,
  }
}

export async function recordGameWinInDb(env, ownerId, game) {
  const db = getDb(env)
  if (!db || !ownerId) return false
  try {
    await ensureSchema(db)
    const now = Date.now()
    const c = game === 'chess' ? 1 : 0
    const r = game === 'rps' ? 1 : 0
    const q = game === 'quiz' ? 1 : 0
    await db.execute({
      sql: `INSERT INTO game_stats (device_id, chess_wins, rps_wins, quiz_wins, updated_at)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(device_id) DO UPDATE SET
              chess_wins = game_stats.chess_wins + excluded.chess_wins,
              rps_wins = game_stats.rps_wins + excluded.rps_wins,
              quiz_wins = game_stats.quiz_wins + excluded.quiz_wins,
              updated_at = excluded.updated_at`,
      args: [ownerId, c, r, q, now],
    })
    return true
  } catch (err) {
    console.error('Turso recordGameWin error:', err?.message || err)
    return false
  }
}

export async function renameSessionInDb(env, ownerId, sessionId, title) {
  const db = getDb(env)
  if (!db || !ownerId || !sessionId) return false
  try {
    await ensureSchema(db)
    await db.execute({
      sql: `UPDATE sessions SET title = ? WHERE id = ? AND device_id = ?`,
      args: [String(title || 'New conversation').slice(0, 80), sessionId, ownerId],
    })
    return true
  } catch (err) {
    console.error('Turso renameSession error:', err?.message || err)
    return false
  }
}

export async function deleteSessionInDb(env, ownerId, sessionId) {
  const db = getDb(env)
  if (!db || !ownerId || !sessionId) return false
  try {
    await ensureSchema(db)
    await db.batch(
      [
        {
          sql: `DELETE FROM messages WHERE session_id = ? AND session_id IN (SELECT id FROM sessions WHERE device_id = ?)`,
          args: [sessionId, ownerId],
        },
        {
          sql: `DELETE FROM sessions WHERE id = ? AND device_id = ?`,
          args: [sessionId, ownerId],
        },
      ],
      'write'
    )
    return true
  } catch (err) {
    console.error('Turso deleteSession error:', err?.message || err)
    return false
  }
}

export async function clearOwnerInDb(env, ownerId) {
  const db = getDb(env)
  if (!db || !ownerId) return false
  try {
    await ensureSchema(db)
    await db.batch(
      [
        {
          sql: `DELETE FROM messages WHERE session_id IN (SELECT id FROM sessions WHERE device_id = ?)`,
          args: [ownerId],
        },
        {
          sql: `DELETE FROM emotion_events WHERE device_id = ?`,
          args: [ownerId],
        },
        {
          sql: `DELETE FROM sessions WHERE device_id = ?`,
          args: [ownerId],
        },
      ],
      'write'
    )
    return true
  } catch (err) {
    console.error('Turso clearOwner error:', err?.message || err)
    return false
  }
}
