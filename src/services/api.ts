const API_BASE = import.meta.env.VITE_API_BASE || ''

export interface MemoryItem {
  id: string
  category: string
  key: string
  value: string
  updatedAt: number
}

export interface AuthUser {
  id: string
  email: string
  name: string
}

export interface PresentationSlide {
  id: string
  layout: 'title' | 'bullets' | 'split' | 'quote' | 'summary'
  title: string
  subtitle?: string
  highlight?: string
  bullets: string[]
  speakerNotes?: string
}

export interface PresentationArtifact {
  id: string
  type: 'presentation'
  title: string
  subtitle?: string
  theme: 'midnight' | 'porcelain' | 'lamp' | 'sage'
  slides: PresentationSlide[]
}

export interface QuizQuestion {
  id: string
  type: 'mcq' | 'short'
  prompt: string
  options: string[]
  correctIndex: number
  acceptableAnswers: string[]
  hint?: string
  explanation?: string
}

export interface QuizArtifact {
  id: string
  type: 'quiz'
  title: string
  topic?: string
  questions: QuizQuestion[]
}

export interface VideoScene {
  id: string
  title: string
  duration: number
  caption?: string
}

export interface VideoArtifact {
  id: string
  type: 'video'
  title: string
  subject?: string
  theme: 'midnight' | 'chalkboard' | 'porcelain' | 'warm'
  fps?: 30 | 60
  scenes: VideoScene[]
  code: string
}

export type CanvasArtifact = PresentationArtifact | QuizArtifact | VideoArtifact

export interface AttachmentPayload {
  name: string
  kind: 'image' | 'text'
  mimeType: string
  dataUrl?: string
  text?: string
}

export interface ChatRequest {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>
  attachments?: AttachmentPayload[]
  deviceId?: string
  sessionId?: string
  sessionTitle?: string
  lastUserMessageId?: string
  mood?: string | null
  pacing?: string
  messageLength?: string
  crisis?: boolean
  severe?: boolean
  stream?: boolean
}

export interface ChatResponse {
  reply: string
  thinking?: string
  artifact?: CanvasArtifact | null
  mood?: string
  angerScore?: number
  approach?: string
  options?: string[]
  inviteGame?: 'none' | 'chess' | 'rps' | 'quiz'
  inviteBreathing?: boolean
  memories?: MemoryItem[]
}

export interface ChatStreamCallbacks {
  onStatus?: (stage: 'thinking' | 'canvas') => void
  onThinking?: (delta: string) => void
  onReply?: (delta: string) => void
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

function normalizeChatResponse(data: Record<string, unknown>): ChatResponse {
  const reply = typeof data.reply === 'string' ? data.reply.trim() : ''
  if (!reply) throw new ChatError('The reply came back empty.', 'empty')

  return {
    reply,
    thinking: typeof data.thinking === 'string' && data.thinking.trim() ? data.thinking.trim() : undefined,
    artifact: data.artifact && typeof data.artifact === 'object' ? (data.artifact as CanvasArtifact) : null,
    mood: typeof data.mood === 'string' ? data.mood : undefined,
    angerScore: typeof data.angerScore === 'number' ? data.angerScore : undefined,
    approach: typeof data.approach === 'string' ? data.approach : undefined,
    options: Array.isArray(data.options) ? (data.options as string[]) : [],
    inviteGame: (data.inviteGame as ChatResponse['inviteGame']) || 'none',
    inviteBreathing: Boolean(data.inviteBreathing),
    memories: Array.isArray(data.memories) ? (data.memories as MemoryItem[]) : undefined,
  }
}

export async function sendChatMessage(
  payload: ChatRequest,
  callbacks?: ChatStreamCallbacks
): Promise<ChatResponse> {
  const controller = new AbortController()
  let timer = setTimeout(() => controller.abort(), 110000)
  const resetTimer = () => {
    clearTimeout(timer)
    timer = setTimeout(() => controller.abort(), 90000)
  }

  try {
    const res = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, stream: Boolean(callbacks) }),
      signal: controller.signal,
    })

    const type = res.headers.get('content-type') || ''

    if (type.includes('text/event-stream') && res.body) {
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let finalPayload: Record<string, unknown> | null = null

      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        resetTimer()
        buffer += decoder.decode(value, { stream: true })
        const events = buffer.split('\n\n')
        buffer = events.pop() || ''

        for (const evt of events) {
          const dataLines = evt
            .split('\n')
            .filter((l) => l.startsWith('data:'))
            .map((l) => l.slice(5).trim())
          if (!dataLines.length) continue
          const rawJson = dataLines.join('\n')
          let parsed: Record<string, unknown>
          try {
            parsed = JSON.parse(rawJson)
          } catch {
            continue
          }
          if (parsed.type === 'status' && (parsed.stage === 'thinking' || parsed.stage === 'canvas')) {
            callbacks?.onStatus?.(parsed.stage)
          } else if (parsed.type === 'thinking' && typeof parsed.delta === 'string') {
            callbacks?.onThinking?.(parsed.delta)
          } else if (parsed.type === 'reply' && typeof parsed.delta === 'string') {
            callbacks?.onReply?.(parsed.delta)
          } else if (parsed.type === 'error') {
            const msg =
              typeof parsed.error === 'string' && parsed.error.trim()
                ? parsed.error.trim()
                : 'There is no server answer right now.'
            throw new ChatError(msg, 'server')
          } else if (parsed.type === 'done') {
            finalPayload = parsed
          }
        }
      }

      if (!finalPayload) {
        throw new ChatError('The reply stream ended early.', 'empty')
      }
      return normalizeChatResponse(finalPayload)
    }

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
    return normalizeChatResponse(data)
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
      credentials: 'include',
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

export async function fetchCurrentUser(): Promise<{
  user: AuthUser | null
  authConfigured: boolean
  tursoConfigured: boolean
} | null> {
  try {
    const res = await fetch(`${API_BASE}/api/auth`, { credentials: 'include' })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function signupUser(payload: {
  name: string
  email: string
  password: string
  deviceId: string
}): Promise<AuthUser> {
  const res = await fetch(`${API_BASE}/api/auth`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'signup', ...payload }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data?.user) {
    throw new Error(data?.error || 'Could not create account.')
  }
  return data.user
}

export async function loginUser(payload: {
  email: string
  password: string
  deviceId: string
}): Promise<AuthUser> {
  const res = await fetch(`${API_BASE}/api/auth`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'login', ...payload }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data?.user) {
    throw new Error(data?.error || 'Could not sign in.')
  }
  return data.user
}

export async function logoutUser() {
  try {
    await fetch(`${API_BASE}/api/auth`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    })
  } catch {
    /* ignore */
  }
}

export async function fetchSyncedSessions(deviceId: string) {
  try {
    const res = await fetch(`${API_BASE}/api/sessions?deviceId=${encodeURIComponent(deviceId)}`, {
      credentials: 'include',
    })
    if (!res.ok) return null
    const data = await res.json()
    return data?.enabled ? data : null
  } catch {
    return null
  }
}

export async function syncSessionAction(payload: {
  deviceId: string
  action: 'game_win' | 'rename' | 'delete' | 'clear' | 'delete_memory' | 'clear_memories'
  sessionId?: string
  title?: string
  game?: 'chess' | 'rps' | 'quiz'
  memoryId?: string
}) {
  try {
    await fetch(`${API_BASE}/api/sessions`, {
      method: 'POST',
      credentials: 'include',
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
