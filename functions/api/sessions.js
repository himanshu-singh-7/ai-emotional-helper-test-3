import {
  clearDeviceInDb,
  deleteSessionInDb,
  getSessionsForDevice,
  isTursoConfigured,
  recordGameWinInDb,
  renameSessionInDb,
} from '../../shared/db.js'

export async function onRequestGet(context) {
  if (!isTursoConfigured(context.env)) {
    return json({ enabled: false, sessions: [], gameStats: null }, 200)
  }
  const url = new URL(context.request.url)
  const deviceId = (url.searchParams.get('deviceId') || '').trim()
  if (!deviceId) return json({ error: 'Missing deviceId' }, 400)
  const data = await getSessionsForDevice(context.env, deviceId)
  return json(data, 200)
}

export async function onRequestPost(context) {
  if (!isTursoConfigured(context.env)) {
    return json({ enabled: false, ok: false }, 200)
  }
  const body = await context.request.json()
  const deviceId = typeof body?.deviceId === 'string' ? body.deviceId.trim() : ''
  if (!deviceId) return json({ error: 'Missing deviceId' }, 400)

  switch (body.action) {
    case 'game_win':
      await recordGameWinInDb(context.env, deviceId, body.game)
      return json({ ok: true }, 200)
    case 'rename':
      await renameSessionInDb(context.env, deviceId, body.sessionId, body.title)
      return json({ ok: true }, 200)
    case 'delete':
      await deleteSessionInDb(context.env, deviceId, body.sessionId)
      return json({ ok: true }, 200)
    case 'clear':
      await clearDeviceInDb(context.env, deviceId)
      return json({ ok: true }, 200)
    default:
      return json({ error: 'Unknown action' }, 400)
  }
}

function json(payload, status) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}
