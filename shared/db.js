import { createClient } from '@libsql/client/web'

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

export async function syncChatTurn(
  env,
  { deviceId, sessionId, title, userMessage, assistantMessage, prediction }
) {
  const db = getDb(env)
  if (!db || !deviceId || !sessionId) return false

  try {
    await ensureSchema(db)
    const now = Date.now()
    const safeTitle = (title || 'New conversation').slice(0, 80)

    await db.execute({
      sql: `INSERT INTO sessions (id, device_id, title, mood, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              title = CASE WHEN sessions.title = 'New conversation' THEN excluded.title ELSE sessions.title END,
              mood = COALESCE(excluded.mood, sessions.mood),
              updated_at = excluded.updated_at`,
      args: [sessionId, deviceId, safeTitle, prediction?.mood ?? null, now, now],
    })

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
                id, session_id, role, content, mood, options_json, invite_game, invite_breathing, created_at
              ) VALUES (?, ?, 'assistant', ?, ?, ?, ?, ?, ?)`,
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
          deviceId,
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

export async function getSessionsForDevice(env, deviceId) {
  const db = getDb(env)
  if (!db || !deviceId) return { enabled: false, sessions: [], gameStats: null }

  await ensureSchema(db)

  const sessionRows = await db.execute({
    sql: `SELECT id, title, mood, created_at, updated_at
          FROM sessions
          WHERE device_id = ?
          ORDER BY updated_at DESC
          LIMIT 60`,
    args: [deviceId],
  })

  const messageRows = await db.execute({
    sql: `SELECT m.id, m.session_id, m.role, m.content, m.mood, m.options_json, m.invite_game, m.invite_breathing, m.crisis, m.created_at
          FROM messages m
          INNER JOIN sessions s ON s.id = m.session_id
          WHERE s.device_id = ?
          ORDER BY m.created_at ASC`,
    args: [deviceId],
  })

  const statsRow = await db.execute({
    sql: `SELECT chess_wins, rps_wins, quiz_wins FROM game_stats WHERE device_id = ?`,
    args: [deviceId],
  })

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

  const stats = statsRow.rows[0]
  const gameStats = stats
    ? {
        chessWins: Number(stats.chess_wins || 0),
        rpsWins: Number(stats.rps_wins || 0),
        quizWins: Number(stats.quiz_wins || 0),
      }
    : { chessWins: 0, rpsWins: 0, quizWins: 0 }

  return { enabled: true, sessions, gameStats }
}

export async function recordGameWinInDb(env, deviceId, game) {
  const db = getDb(env)
  if (!db || !deviceId) return false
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
      args: [deviceId, c, r, q, now],
    })
    return true
  } catch (err) {
    console.error('Turso recordGameWin error:', err?.message || err)
    return false
  }
}

export async function renameSessionInDb(env, deviceId, sessionId, title) {
  const db = getDb(env)
  if (!db || !deviceId || !sessionId) return false
  try {
    await ensureSchema(db)
    await db.execute({
      sql: `UPDATE sessions SET title = ? WHERE id = ? AND device_id = ?`,
      args: [String(title || 'New conversation').slice(0, 80), sessionId, deviceId],
    })
    return true
  } catch (err) {
    console.error('Turso renameSession error:', err?.message || err)
    return false
  }
}

export async function deleteSessionInDb(env, deviceId, sessionId) {
  const db = getDb(env)
  if (!db || !deviceId || !sessionId) return false
  try {
    await ensureSchema(db)
    await db.batch(
      [
        {
          sql: `DELETE FROM messages WHERE session_id = ? AND session_id IN (SELECT id FROM sessions WHERE device_id = ?)`,
          args: [sessionId, deviceId],
        },
        {
          sql: `DELETE FROM sessions WHERE id = ? AND device_id = ?`,
          args: [sessionId, deviceId],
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

export async function clearDeviceInDb(env, deviceId) {
  const db = getDb(env)
  if (!db || !deviceId) return false
  try {
    await ensureSchema(db)
    await db.batch(
      [
        {
          sql: `DELETE FROM messages WHERE session_id IN (SELECT id FROM sessions WHERE device_id = ?)`,
          args: [deviceId],
        },
        {
          sql: `DELETE FROM emotion_events WHERE device_id = ?`,
          args: [deviceId],
        },
        {
          sql: `DELETE FROM sessions WHERE device_id = ?`,
          args: [deviceId],
        },
      ],
      'write'
    )
    return true
  } catch (err) {
    console.error('Turso clearDevice error:', err?.message || err)
    return false
  }
}
