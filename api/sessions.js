import {
  clearDeviceInDb,
  deleteSessionInDb,
  getSessionsForDevice,
  isTursoConfigured,
  recordGameWinInDb,
  renameSessionInDb,
} from '../shared/db.js'

export default async function handler(req, res) {
  if (!isTursoConfigured(process.env)) {
    return res.status(200).json({ enabled: false, sessions: [], gameStats: null })
  }

  try {
    if (req.method === 'GET') {
      const deviceId = typeof req.query?.deviceId === 'string' ? req.query.deviceId.trim() : ''
      if (!deviceId) return res.status(400).json({ error: 'Missing deviceId' })
      const data = await getSessionsForDevice(process.env, deviceId)
      return res.status(200).json(data)
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
      const deviceId = typeof body?.deviceId === 'string' ? body.deviceId.trim() : ''
      if (!deviceId) return res.status(400).json({ error: 'Missing deviceId' })

      switch (body.action) {
        case 'game_win':
          await recordGameWinInDb(process.env, deviceId, body.game)
          return res.status(200).json({ ok: true })
        case 'rename':
          await renameSessionInDb(process.env, deviceId, body.sessionId, body.title)
          return res.status(200).json({ ok: true })
        case 'delete':
          await deleteSessionInDb(process.env, deviceId, body.sessionId)
          return res.status(200).json({ ok: true })
        case 'clear':
          await clearDeviceInDb(process.env, deviceId)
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
