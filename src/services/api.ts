const API_BASE = import.meta.env.VITE_API_BASE || ''

export interface ChatRequest {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>
  mood?: string | null
  pacing?: string
  messageLength?: string
  supportMode?: string
  crisis?: boolean
  severe?: boolean
}

export class ChatError extends Error {
  constructor(message: string, readonly kind: 'offline' | 'server' | 'empty') {
    super(message)
    this.name = 'ChatError'
  }
}

export async function sendChatMessage(payload: ChatRequest): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 45000)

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
    return reply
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

export async function checkHealth() {
  try {
    const res = await fetch(`${API_BASE}/api/health`)
    return res.ok
  } catch {
    return false
  }
}
