import { isAuthConfigured, readAuthUserFromCookieHeader } from '../shared/auth.js'
import {
  clearMemoriesForOwner,
  clearOwnerInDb,
  deleteMemoryForOwner,
  deleteSessionInDb,
  getSessionsForOwner,
  isTursoConfigured,
  ownerKeyFor,
  recordGameWinInDb,
  renameSessionInDb,
} from '../shared/db.js'

export default async function handler(req, res) {
  if (!isTursoConfigured(process.env)) {
    return res.status(200).json({ enabled: false, sessions: [], gameStats: null, memories: [] })
  }

  try {
    const authUser = await readAuthUserFromCookieHeader(req.headers?.cookie || '', process.env)
    if (!authUser && isAuthConfigured(process.env)) {
      return res.status(401).json({ error: 'Please log in first.' })
    }

    if (req.method === 'GET') {
      const deviceId = typeof req.query?.deviceId === 'string' ? req.query.deviceId.trim() : ''
      const ownerId = ownerKeyFor({ userId: authUser?.id, deviceId })
      if (!ownerId) return res.status(400).json({ error: 'Missing owner identifier' })
      const data = await getSessionsForOwner(process.env, ownerId)
      return res.status(200).json(data)
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
      const deviceId = typeof body?.deviceId === 'string' ? body.deviceId.trim() : ''
      const ownerId = ownerKeyFor({ userId: authUser?.id, deviceId })
      if (!ownerId) return res.status(400).json({ error: 'Missing owner identifier' })

      switch (body.action) {
        case 'game_win':
          await recordGameWinInDb(process.env, ownerId, body.game)
          return res.status(200).json({ ok: true })
        case 'rename':
          await renameSessionInDb(process.env, ownerId, body.sessionId, body.title)
          return res.status(200).json({ ok: true })
        case 'delete':
          await deleteSessionInDb(process.env, ownerId, body.sessionId)
          return res.status(200).json({ ok: true })
        case 'clear':
          await clearOwnerInDb(process.env, ownerId)
          return res.status(200).json({ ok: true })
        case 'delete_memory':
          await deleteMemoryForOwner(process.env, ownerId, body.memoryId)
          return res.status(200).json({ ok: true })
        case 'clear_memories':
          await clearMemoriesForOwner(process.env, ownerId)
          return res.status(200).json({ ok: true })
        default:
          return res.status(400).json({ error: 'Unknown action' })
      }
    }

    res.setHeader('Allow', 'GET, POST')
    return res.status(405).json({ error: 'Method not allowed' })
  } catch (err) {
    console.error('Sessions API error:', err?.message || err)
    return res.status(500).json({ error: 'Database request failed' })
  }
}
