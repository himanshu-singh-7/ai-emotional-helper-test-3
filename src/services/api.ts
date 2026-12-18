import {
  extractCanvasArtifact,
  extractPartialCanvasDraft,
  stitchCanvasContinuation,
} from '../../shared/companion.js'
import { extractOpenUiBlock } from '../../shared/openui.js'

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

export type SlideLayout =
  | 'title'
  | 'editorial'
  | 'bullets'
  | 'split'
  | 'metrics'
  | 'compare'
  | 'timeline'
  | 'quote'
  | 'summary'

export interface SlideMetric {
  value: string
  label: string
  note?: string
}

export interface SlideCompareSide {
  heading: string
  points: string[]
}

export interface SlideStep {
  label: string
  detail?: string
}

export interface PresentationSlide {
  id: string
  layout: SlideLayout | 'gallery'
  kicker?: string
  title: string
  subtitle?: string
  highlight?: string
  imageUrl?: string
  imageFallbackUrl?: string
  imageKind?: 'logo' | 'portrait' | 'photo'
  imageAlt?: string
  imageCaption?: string
  gallery?: Array<{
    url: string
    fallbackUrl?: string
    caption?: string
    alt?: string
  }>
  bullets: string[]
  metrics?: SlideMetric[]
  compare?: {
    left: SlideCompareSide
    right: SlideCompareSide
  }
  steps?: SlideStep[]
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
  audio?: {
    music?: 'warm-pad' | 'study-pulse' | 'ambient-drone' | 'off'
    sfx?: boolean
  }
  scenes: VideoScene[]
  images?: Array<{
    url: string
    fallbackUrl?: string
    title?: string
    kind?: 'logo' | 'portrait' | 'photo'
  }>
  code: string
  incomplete?: boolean
  partialCode?: string
  rawPrefix?: string
}

export interface PluginPreferencesPayload {
  tokenEconomizer?: boolean
  openui?: boolean
  canvasStudio?: boolean
  webSearch?: boolean
  browser?: boolean
}

export interface EconomizerStats {
  activeTools?: string[]
  prunedTools?: string[]
  savedTokensEst?: number
  historyCompactedTurns?: number
  checkpointResumed?: boolean
}

export interface BrowserPageItem {
  url: string
  siteName?: string
  title: string
  excerpt?: string
  description?: string
  faviconUrl?: string
}

export interface BrowserElementItem {
  tag: 'link' | 'button'
  label: string
  url?: string
}

export interface BrowserStepItem {
  id: string
  action: string
  target: string
  url?: string
  status: 'running' | 'ok' | 'error' | 'skipped'
  detail?: string
  router?: string
}

export interface BrowserArtifact {
  id: string
  type: 'browser'
  title: string
  currentUrl: string
  faviconUrl?: string
  screenshotDataUrl?: string
  status?: 'ready' | 'navigating' | 'routing' | 'done' | 'error'
  summary: string
  pages: BrowserPageItem[]
  elements: BrowserElementItem[]
  images?: Array<{
    url: string
    fallbackUrl?: string
    title?: string
    kind?: 'logo' | 'portrait' | 'photo'
  }>
  steps: BrowserStepItem[]
  incomplete?: boolean
}

export type CanvasArtifact = PresentationArtifact | QuizArtifact | VideoArtifact | BrowserArtifact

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
  plugins?: PluginPreferencesPayload
  resumeDraft?: {
    kind?: string
    rawPrefix?: string
    partialReply?: string
  }
}

export interface ChatResponse {
  reply: string
  thinking?: string
  artifact?: CanvasArtifact | null
  openui?: { root: unknown } | null
  economizer?: EconomizerStats
  mood?: string
  angerScore?: number
  approach?: string
  options?: string[]
  inviteGame?: 'none' | 'chess' | 'rps' | 'quiz'
  inviteBreathing?: boolean
  memories?: MemoryItem[]
  searchSources?: Array<{ title: string; url: string }>
  groundedImagesCount?: number
  partialRecovered?: boolean
}

export interface ChatStreamCallbacks {
  onStatus?: (stage: 'thinking' | 'canvas' | 'browser') => void
  onThinking?: (delta: string) => void
  onReply?: (delta: string) => void
  onCanvasProgress?: (artifact: CanvasArtifact | null, rawCanvas: string) => void
  onBrowserStep?: (artifact: BrowserArtifact) => void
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
  constructor(
    message: string,
    readonly kind: 'offline' | 'server' | 'empty' | 'auth' | 'bad_request'
  ) {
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
    openui: data.openui && typeof data.openui === 'object' ? (data.openui as ChatResponse['openui']) : null,
    economizer:
      data.economizer && typeof data.economizer === 'object'
        ? (data.economizer as EconomizerStats)
        : undefined,
    mood: typeof data.mood === 'string' ? data.mood : undefined,
    angerScore: typeof data.angerScore === 'number' ? data.angerScore : undefined,
    approach: typeof data.approach === 'string' ? data.approach : undefined,
    options: Array.isArray(data.options) ? (data.options as string[]) : [],
    inviteGame: (data.inviteGame as ChatResponse['inviteGame']) || 'none',
    inviteBreathing: Boolean(data.inviteBreathing),
    memories: Array.isArray(data.memories) ? (data.memories as MemoryItem[]) : undefined,
    searchSources: Array.isArray(data.searchSources)
      ? (data.searchSources as Array<{ title: string; url: string }>)
      : undefined,
    groundedImagesCount:
      typeof data.groundedImagesCount === 'number' ? data.groundedImagesCount : undefined,
  }
}

function recoverPartialReply(raw: string): string {
  return raw
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/<openui\b[\s\S]*$/i, '')
    .replace(/<canvas\b[\s\S]*$/i, '')
    .replace(/<ocita_canvas\b[\s\S]*$/i, '')
    .replace(/```json\s*\{[\s\S]*"artifact"[\s\S]*$/i, '')
    .trim()
}

function buildSalvagedResponse(
  payload: ChatRequest,
  accReply: string,
  accThinking: string,
  accCanvasRaw: string
): ChatResponse | null {
  const combinedCanvas = payload.resumeDraft?.rawPrefix
    ? stitchCanvasContinuation(payload.resumeDraft.rawPrefix, accCanvasRaw)
    : accCanvasRaw

  if (combinedCanvas && /<canvas\b/i.test(combinedCanvas)) {
    const { artifact } = extractCanvasArtifact(combinedCanvas)
    const { reply: cleanedText, openuiAst } = extractOpenUiBlock(recoverPartialReply(accReply))
    if (artifact) {
      return {
        reply:
          cleanedText ||
          payload.resumeDraft?.partialReply ||
          'Connection dropped mid-generation, so I saved your progress in Canvas. Click Continue from checkpoint to finish the rest.',
        thinking: accThinking.trim() || undefined,
        artifact,
        openui: openuiAst,
        mood: payload.mood || undefined,
        options: [],
        inviteGame: 'none',
        inviteBreathing: false,
        partialRecovered: Boolean((artifact as { incomplete?: boolean }).incomplete),
      }
    }
  }

  const { reply: cleanedPartial, openuiAst } = extractOpenUiBlock(recoverPartialReply(accReply))
  if (cleanedPartial.length >= 45 || openuiAst) {
    return {
      reply: cleanedPartial || payload.resumeDraft?.partialReply || 'Here is what came through so far.',
      thinking: accThinking.trim() || undefined,
      openui: openuiAst,
      mood: payload.mood || undefined,
      options: [],
      inviteGame: 'none',
      inviteBreathing: false,
      artifact: null,
      partialRecovered: true,
    }
  }
  return null
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function runChatAttempt(
  payload: ChatRequest,
  stream: boolean,
  callbacks?: ChatStreamCallbacks,
  accumulator?: { thinking: string; reply: string; canvasRaw: string }
): Promise<ChatResponse> {
  const controller = new AbortController()
  let timer = setTimeout(() => controller.abort(), stream ? 95000 : 85000)
  const resetTimer = () => {
    clearTimeout(timer)
    timer = setTimeout(() => controller.abort(), 75000)
  }

  let accThinking = accumulator?.thinking || ''
  let accReply = accumulator?.reply || ''
  let accCanvasRaw = accumulator?.canvasRaw || ''

  try {
    const res = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, stream }),
      signal: controller.signal,
    })

    if (res.status === 401) {
      const data = await res.json().catch(() => ({}))
      throw new ChatError(
        typeof data?.error === 'string' && data.error.trim()
          ? data.error.trim()
          : 'Please log in or create an account to chat with Ocita.',
        'auth'
      )
    }
    if (res.status === 400) {
      const data = await res.json().catch(() => ({}))
      throw new ChatError(
        typeof data?.error === 'string' && data.error.trim()
          ? data.error.trim()
          : 'Invalid chat message.',
        'bad_request'
      )
    }

    const type = res.headers.get('content-type') || ''

    if (type.includes('text/event-stream') && res.body) {
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let finalPayload: Record<string, unknown> | null = null

      try {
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
            if (
              parsed.type === 'status' &&
              (parsed.stage === 'thinking' || parsed.stage === 'canvas' || parsed.stage === 'browser')
            ) {
              callbacks?.onStatus?.(parsed.stage)
            } else if (
              parsed.type === 'browser_step' &&
              parsed.artifact &&
              typeof parsed.artifact === 'object'
            ) {
              callbacks?.onBrowserStep?.(parsed.artifact as BrowserArtifact)
            } else if (parsed.type === 'thinking' && typeof parsed.delta === 'string') {
              accThinking += parsed.delta
              if (accumulator) accumulator.thinking = accThinking
              callbacks?.onThinking?.(parsed.delta)
            } else if (parsed.type === 'reply' && typeof parsed.delta === 'string') {
              accReply += parsed.delta
              if (accumulator) accumulator.reply = accReply
              callbacks?.onReply?.(parsed.delta)
            } else if (parsed.type === 'canvas_raw' && typeof parsed.delta === 'string') {
              accCanvasRaw += parsed.delta
              if (accumulator) accumulator.canvasRaw = accCanvasRaw
              const { artifact } = extractCanvasArtifact(accCanvasRaw)
              callbacks?.onCanvasProgress?.(artifact, accCanvasRaw)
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
      } catch (streamErr) {
        if (accCanvasRaw && /<canvas\b/i.test(accCanvasRaw)) {
          throw streamErr
        }
        const salvaged = buildSalvagedResponse(payload, accReply, accThinking, accCanvasRaw)
        if (salvaged && !salvaged.partialRecovered) return salvaged
        throw streamErr
      }

      if (!finalPayload) {
        const salvaged = buildSalvagedResponse(payload, accReply, accThinking, accCanvasRaw)
        if (salvaged && !salvaged.partialRecovered) return salvaged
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

export async function sendChatMessage(
  payload: ChatRequest,
  callbacks?: ChatStreamCallbacks
): Promise<ChatResponse> {
  const attempts: Array<{ stream: boolean; delayMs: number }> = callbacks
    ? [
        { stream: true, delayMs: 0 },
        { stream: false, delayMs: 650 },
        { stream: false, delayMs: 1400 },
      ]
    : [
        { stream: false, delayMs: 0 },
        { stream: false, delayMs: 750 },
      ]

  const acc = {
    thinking: '',
    reply: payload.resumeDraft?.partialReply || '',
    canvasRaw: payload.resumeDraft?.rawPrefix || '',
  }
  let lastError: unknown = null

  for (let i = 0; i < attempts.length; i++) {
    const { stream, delayMs } = attempts[i]
    if (delayMs > 0) {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) break
      await sleep(delayMs)
    }

    const partial = acc.canvasRaw ? extractPartialCanvasDraft(acc.canvasRaw) : null
    const attemptPayload: ChatRequest =
      partial && !partial.closed
        ? {
            ...payload,
            resumeDraft: {
              kind: partial.kind,
              rawPrefix: partial.rawPrefix,
              partialReply: recoverPartialReply(acc.reply),
            },
          }
        : payload

    try {
      return await runChatAttempt(attemptPayload, stream, stream ? callbacks : undefined, acc)
    } catch (err) {
      lastError = err
      if (err instanceof ChatError && (err.kind === 'auth' || err.kind === 'bad_request')) {
        throw err
      }
    }
  }

  const salvaged = buildSalvagedResponse(payload, acc.reply, acc.thinking, acc.canvasRaw)
  if (salvaged) return salvaged

  throw lastError instanceof Error
    ? lastError
    : new ChatError('Ocita cannot reach the server.', 'offline')
}

export async function navigateBrowserSession({
  url = '',
  goal = '',
}: {
  url?: string
  goal?: string
}): Promise<BrowserArtifact | null> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 14000)
  try {
    const res = await fetch(`${API_BASE}/api/browser`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ navigate: true, mode: 'session', url, goal }),
      signal: controller.signal,
    })
    if (!res.ok) return null
    const data = await res.json().catch(() => null)
    return data?.artifact && data.artifact.type === 'browser' ? (data.artifact as BrowserArtifact) : null
  } catch {
    return null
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
