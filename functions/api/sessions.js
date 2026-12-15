import { isAuthConfigured, readAuthUserFromCookieHeader } from '../../shared/auth.js'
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
} from '../../shared/db.js'

export async function onRequestGet(context) {
  if (!isTursoConfigured(context.env)) {
    return json({ enabled: false, sessions: [], gameStats: null, memories: [] }, 200)
  }
  const authUser = await readAuthUserFromCookieHeader(
    context.request.headers.get('cookie') || '',
    context.env
  )
  if (!authUser && isAuthConfigured(context.env)) {
    return json({ error: 'Please log in first.' }, 401)
  }
  const url = new URL(context.request.url)
  const deviceId = (url.searchParams.get('deviceId') || '').trim()
  const ownerId = ownerKeyFor({ userId: authUser?.id, deviceId })
  if (!ownerId) return json({ error: 'Missing owner identifier' }, 400)
  const data = await getSessionsForOwner(context.env, ownerId)
  return json(data, 200)
}

export async function onRequestPost(context) {
  if (!isTursoConfigured(context.env)) {
    return json({ enabled: false, ok: false }, 200)
  }
  const authUser = await readAuthUserFromCookieHeader(
    context.request.headers.get('cookie') || '',
    context.env
  )
  if (!authUser && isAuthConfigured(context.env)) {
    return json({ error: 'Please log in first.' }, 401)
  }
  const body = await context.request.json()
  const deviceId = typeof body?.deviceId === 'string' ? body.deviceId.trim() : ''
  const ownerId = ownerKeyFor({ userId: authUser?.id, deviceId })
  if (!ownerId) return json({ error: 'Missing owner identifier' }, 400)

  switch (body.action) {
    case 'game_win':
      await recordGameWinInDb(context.env, ownerId, body.game)
      return json({ ok: true }, 200)
    case 'rename':
      await renameSessionInDb(context.env, ownerId, body.sessionId, body.title)
      return json({ ok: true }, 200)
    case 'delete':
      await deleteSessionInDb(context.env, ownerId, body.sessionId)
      return json({ ok: true }, 200)
    case 'clear':
      await clearOwnerInDb(context.env, ownerId)
      return json({ ok: true }, 200)
    case 'delete_memory':
      await deleteMemoryForOwner(context.env, ownerId, body.memoryId)
      return json({ ok: true }, 200)
    case 'clear_memories':
      await clearMemoriesForOwner(context.env, ownerId)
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
