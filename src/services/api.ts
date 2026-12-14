const API_BASE = import.meta.env.VITE_API_BASE || ''

export interface ChatRequest {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>
  deviceId?: string
  sessionId?: string
  sessionTitle?: string
  lastUserMessageId?: string
  mood?: string | null
  pacing?: string
  messageLength?: string
  crisis?: boolean
  severe?: boolean
}

export interface ChatResponse {
  reply: string
  mood?: string
  angerScore?: number
  approach?: string
  options?: string[]
  inviteGame?: 'none' | 'chess' | 'rps' | 'quiz'
  inviteBreathing?: boolean
}

export interface ChessMoveResponse {
  san: string
  from: string
  to: string
  fen: string
  comment: string
  inCheck: boolean
  gameOver: boolean
  isCheckmate: boolean
  isDraw: boolean
  turn: 'w' | 'b'
  source: 'clef' | 'engine'
}

export class ChatError extends Error {
  constructor(message: string, readonly kind: 'offline' | 'server' | 'empty') {
    super(message)
    this.name = 'ChatError'
  }
}

export async function sendChatMessage(payload: ChatRequest): Promise<ChatResponse> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 55000)

  try {
    const res = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })

    const type = res.headers.get('content-type') || ''
    if (!type.includes('application/json')) {
      throw new ChatError('There is no server answer right now.', 'server')
    }

    const data = await res.json()
    if (!res.ok) {
      const msg =
        typeof data?.error === 'string' && data.error.trim()
          ? data.error.trim()
          : 'There is no server answer right now.'
      throw new ChatError(msg, 'server')
    }
    const reply = typeof data.reply === 'string' ? data.reply.trim() : ''
    if (!reply) throw new ChatError('The reply came back empty.', 'empty')

    return {
      reply,
      mood: typeof data.mood === 'string' ? data.mood : undefined,
      angerScore: typeof data.angerScore === 'number' ? data.angerScore : undefined,
      approach: typeof data.approach === 'string' ? data.approach : undefined,
      options: Array.isArray(data.options) ? data.options : [],
      inviteGame: data.inviteGame || 'none',
      inviteBreathing: Boolean(data.inviteBreathing),
    }
  } catch (error) {
    if (error instanceof ChatError) throw error
    if ((error as Error)?.name === 'AbortError') {
      throw new ChatError('Ocita took too long to answer.', 'offline')
    }
    throw new ChatError('Ocita cannot reach the server.', 'offline')
  } finally {
    clearTimeout(timer)
  }
}

export async function requestChessMove(fen: string, mood?: string | null): Promise<ChessMoveResponse> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12000)
  try {
    const res = await fetch(`${API_BASE}/api/chess`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fen, mood }),
      signal: controller.signal,
    })
    if (!res.ok) throw new Error('Chess API unavailable')
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

export async function fetchSyncedSessions(deviceId: string) {
  try {
    const res = await fetch(`${API_BASE}/api/sessions?deviceId=${encodeURIComponent(deviceId)}`)
    if (!res.ok) return null
    const data = await res.json()
    return data?.enabled ? data : null
  } catch {
    return null
  }
}

export async function syncSessionAction(payload: {
  deviceId: string
  action: 'game_win' | 'rename' | 'delete' | 'clear'
  sessionId?: string
  title?: string
  game?: 'chess' | 'rps' | 'quiz'
}) {
  try {
    await fetch(`${API_BASE}/api/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  } catch {
    /* local state remains source of truth when offline */
  }
}

export async function checkHealth() {
  try {
    const res = await fetch(`${API_BASE}/api/health`)
    return res.ok
  } catch {
    return false
  }
}
