import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  fetchCurrentUser,
  fetchSyncedSessions,
  logoutUser,
  syncSessionAction,
  type AuthUser,
  type CanvasArtifact,
  type MemoryItem,
} from '@/services/api.ts'
import { MAX_ATTACHMENTS, type ChatAttachment } from '@/lib/files.ts'

export type Mood =
  | 'calm'
  | 'anxious'
  | 'low'
  | 'angry'
  | 'hopeful'
  | 'overwhelmed'
  | 'okay'

export type Pacing = 'slow' | 'normal' | 'fast'
export type MessageLength = 'concise' | 'balanced' | 'detailed'
export type ThemeMode = 'night' | 'paper'
export type TextSize = 'sm' | 'md' | 'lg'
export type GameId = 'chess' | 'rps' | 'quiz'

export interface PluginPreferences {
  tokenEconomizer: boolean
  openui: boolean
  canvasStudio: boolean
  webSearch: boolean
  browser: boolean
}

export interface Preferences {
  pacing: Pacing
  messageLength: MessageLength
  theme: ThemeMode
  textSize: TextSize
  reduceMotion: boolean
  plugins: PluginPreferences
}

export interface MessageAttachmentMeta {
  id: string
  name: string
  kind: 'image' | 'text'
  mimeType: string
  size: number
  dataUrl?: string
  pageCount?: number
}

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  at: number
  mood?: Mood | null
  crisis?: boolean
  options?: string[]
  inviteGame?: GameId
  inviteBreathing?: boolean
  attachments?: MessageAttachmentMeta[]
  artifact?: CanvasArtifact | null
  openui?: { root: unknown } | null
  thinking?: string
  streaming?: boolean
  streamStage?: 'thinking' | 'writing' | 'canvas'
  streamed?: boolean
  offlineFallback?: boolean
  partialResumable?: boolean
}

export interface ChatSession {
  id: string
  title: string
  createdAt: number
  updatedAt: number
  mood: Mood | null
  messages: Message[]
  safetyAcknowledged: boolean
}

export interface GameStats {
  chessWins: number
  rpsWins: number
  quizWins: number
}

export interface AppState {
  deviceId: string
  user: AuthUser | null
  authChecked: boolean
  authOpen: boolean
  authMode: 'login' | 'signup'
  sessions: ChatSession[]
  activeId: string | null
  prefs: Preferences
  gameStats: GameStats
  memories: MemoryItem[]
  draft: string
  pendingAttachments: ChatAttachment[]
  typingFor: string | null
  isBreathing: boolean
  gamesOpen: boolean
  activeGame: GameId
  canvasOpen: boolean
  activeCanvasId: string | null
  canvasExpanded: boolean
  isFocusMode: boolean
  settingsOpen: boolean
  sidebarOpen: boolean
  lastError: string | null

  createSession: () => string
  selectSession: (id: string) => void
  deleteSession: (id: string) => void
  renameSession: (id: string, title: string) => void
  addMessage: (sessionId: string, message: Omit<Message, 'id' | 'at'> & { at?: number }) => string
  updateMessage: (sessionId: string, messageId: string, patch: Partial<Message>) => void
  updateArtifact: (sessionId: string, artifactId: string, artifact: CanvasArtifact) => void
  setMood: (mood: Mood | null) => void
  setMoodFor: (sessionId: string, mood: Mood | null) => void
  setDraft: (draft: string) => void
  addPendingAttachments: (items: ChatAttachment[]) => void
  removePendingAttachment: (id: string) => void
  clearPendingAttachments: () => void
  setTypingFor: (id: string | null) => void
  setPreferences: (prefs: Partial<Preferences>) => void
  toggleFocusMode: () => void
  setBreathing: (open: boolean) => void
  setGamesOpen: (open: boolean, game?: GameId) => void
  setActiveGame: (game: GameId) => void
  openCanvas: (artifactId?: string | null) => void
  closeCanvas: () => void
  toggleCanvasExpanded: () => void
  recordGameWin: (game: GameId) => void
  setSettingsOpen: (open: boolean) => void
  setSidebarOpen: (open: boolean) => void
  setAuthOpen: (open: boolean, mode?: 'login' | 'signup') => void
  setUser: (user: AuthUser | null) => void
  setMemories: (memories: MemoryItem[]) => void
  deleteMemory: (memoryId: string) => void
  clearMemories: () => void
  logout: () => Promise<void>
  acknowledgeSafety: () => void
  setError: (message: string | null) => void
  clearHistory: () => void
  hydrateFromServer: (replace?: boolean) => Promise<void>
  initAuthAndSync: () => Promise<void>
}

export const DEFAULT_TITLE = 'New conversation'

const defaultPreferences: Preferences = {
  pacing: 'normal',
  messageLength: 'balanced',
  theme: 'paper',
  textSize: 'md',
  reduceMotion: false,
  plugins: {
    tokenEconomizer: true,
    openui: true,
    canvasStudio: true,
    webSearch: true,
    browser: true,
  },
}

const STORAGE_KEY = 'ocita-chat-v2'
const LEGACY_STORAGE_KEY = 'kai-chat-v2'

if (typeof window !== 'undefined') {
  try {
    if (!window.localStorage.getItem(STORAGE_KEY)) {
      const legacy = window.localStorage.getItem(LEGACY_STORAGE_KEY)
      if (legacy) {
        window.localStorage.setItem(STORAGE_KEY, legacy)
        window.localStorage.removeItem(LEGACY_STORAGE_KEY)
      }
    }
  } catch {
    /* ignore storage access errors */
  }
}

function uid() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function makeSession(): ChatSession {
  const now = Date.now()
  return {
    id: uid(),
    title: DEFAULT_TITLE,
    createdAt: now,
    updatedAt: now,
    mood: null,
    messages: [],
    safetyAcknowledged: false,
  }
}

function titleFrom(text: string) {
  const line = text.replace(/\s+/g, ' ').trim()
  if (line.length <= 44) return line || DEFAULT_TITLE
  return `${line.slice(0, 44).trimEnd()}…`
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      deviceId: uid(),
      user: null,
      authChecked: false,
      authOpen: false,
      authMode: 'login',
      sessions: [],
      activeId: null,
      prefs: defaultPreferences,
      gameStats: { chessWins: 0, rpsWins: 0, quizWins: 0 },
      memories: [],
      draft: '',
      pendingAttachments: [],
      typingFor: null,
      isBreathing: false,
      gamesOpen: false,
      activeGame: 'chess',
      canvasOpen: false,
      activeCanvasId: null,
      canvasExpanded: false,
      isFocusMode: false,
      settingsOpen: false,
      sidebarOpen: false,
      lastError: null,

      createSession: () => {
        const state = get()
        const current = state.sessions.find((s) => s.id === state.activeId)
        if (current && current.messages.length === 0) return current.id

        const fresh = makeSession()
        set((state) => ({
          sessions: [
            fresh,
            ...state.sessions.filter((s) => s.messages.length > 0 || s.id === state.activeId),
          ],
          activeId: fresh.id,
          draft: '',
          pendingAttachments: [],
          canvasOpen: false,
          activeCanvasId: null,
          isFocusMode: false,
          sidebarOpen: false,
          lastError: null,
        }))
        return fresh.id
      },

      selectSession: (id) =>
        set({
          activeId: id,
          pendingAttachments: [],
          canvasOpen: false,
          activeCanvasId: null,
          isFocusMode: false,
          sidebarOpen: false,
          lastError: null,
        }),

      deleteSession: (id) => {
        const { deviceId } = get()
        set((state) => {
          const sessions = state.sessions.filter((s) => s.id !== id)
          const activeId = state.activeId === id ? sessions[0]?.id ?? null : state.activeId
          return { sessions, activeId }
        })
        syncSessionAction({ deviceId, action: 'delete', sessionId: id })
      },

      renameSession: (id, title) => {
        const clean = title.trim().slice(0, 80) || DEFAULT_TITLE
        const { deviceId } = get()
        set((state) => ({
          sessions: state.sessions.map((s) => (s.id === id ? { ...s, title: clean } : s)),
        }))
        syncSessionAction({ deviceId, action: 'rename', sessionId: id, title: clean })
      },

      addMessage: (sessionId, message) => {
        const id = uid()
        set((state) => ({
          sessions: state.sessions.map((s) => {
            if (s.id !== sessionId) return s
            const isFirstUser = s.messages.every((m) => m.role !== 'user') && message.role === 'user'
            return {
              ...s,
              title: isFirstUser && s.title === DEFAULT_TITLE ? titleFrom(message.content) : s.title,
              updatedAt: Date.now(),
              safetyAcknowledged: message.crisis ? false : s.safetyAcknowledged,
              messages: [...s.messages, { ...message, id, at: message.at ?? Date.now() }],
            }
          }),
        }))
        return id
      },

      updateMessage: (sessionId, messageId, patch) =>
        set((state) => ({
          sessions: state.sessions.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  messages: s.messages.map((m) => (m.id === messageId ? { ...m, ...patch } : m)),
                }
              : s
          ),
        })),

      updateArtifact: (sessionId, artifactId, artifact) =>
        set((state) => ({
          sessions: state.sessions.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  messages: s.messages.map((m) =>
                    m.artifact?.id === artifactId ? { ...m, artifact } : m
                  ),
                }
              : s
          ),
        })),

      setMood: (mood) =>
        set((state) => {
          if (!state.activeId) return {}
          return {
            sessions: state.sessions.map((s) =>
              s.id === state.activeId ? { ...s, mood, updatedAt: Date.now() } : s
            ),
          }
        }),

      setMoodFor: (sessionId, mood) =>
        set((state) => ({
          sessions: state.sessions.map((s) =>
            s.id === sessionId ? { ...s, mood, updatedAt: Date.now() } : s
          ),
        })),

      setDraft: (draft) => set({ draft }),

      addPendingAttachments: (items) =>
        set((state) => ({
          pendingAttachments: [...state.pendingAttachments, ...items].slice(0, MAX_ATTACHMENTS),
        })),

      removePendingAttachment: (id) =>
        set((state) => ({
          pendingAttachments: state.pendingAttachments.filter((a) => a.id !== id),
        })),

      clearPendingAttachments: () => set({ pendingAttachments: [] }),

      setTypingFor: (id) => set({ typingFor: id }),

      setPreferences: (prefs) =>
        set((state) => ({ prefs: { ...state.prefs, ...prefs } })),

      toggleFocusMode: () => set((state) => ({ isFocusMode: !state.isFocusMode })),

      setBreathing: (open) => set({ isBreathing: open }),

      setGamesOpen: (open, game) =>
        set((state) => ({
          gamesOpen: open,
          activeGame: game ?? state.activeGame,
        })),

      setActiveGame: (game) => set({ activeGame: game }),

      openCanvas: (artifactId) =>
        set((state) => {
          const active = state.sessions.find((s) => s.id === state.activeId)
          const latestArtifact = [...(active?.messages ?? [])]
            .reverse()
            .find((m) => m.artifact)?.artifact
          return {
            canvasOpen: true,
            activeCanvasId: artifactId ?? state.activeCanvasId ?? latestArtifact?.id ?? null,
          }
        }),

      closeCanvas: () => set({ canvasOpen: false, canvasExpanded: false }),

      toggleCanvasExpanded: () => set((state) => ({ canvasExpanded: !state.canvasExpanded })),

      recordGameWin: (game) => {
        const { deviceId } = get()
        set((state) => ({
          gameStats: {
            chessWins: state.gameStats.chessWins + (game === 'chess' ? 1 : 0),
            rpsWins: state.gameStats.rpsWins + (game === 'rps' ? 1 : 0),
            quizWins: state.gameStats.quizWins + (game === 'quiz' ? 1 : 0),
          },
        }))
        syncSessionAction({ deviceId, action: 'game_win', game })
      },

      setSettingsOpen: (open) => set({ settingsOpen: open }),

      setSidebarOpen: (open) => set({ sidebarOpen: open }),

      setAuthOpen: (open, mode) =>
        set((state) => ({
          authOpen: open,
          authMode: mode ?? state.authMode,
        })),

      setUser: (user) => set({ user }),

      setMemories: (memories) => set({ memories }),

      deleteMemory: (memoryId) => {
        const { deviceId } = get()
        set((state) => ({
          memories: state.memories.filter((m) => m.id !== memoryId),
        }))
        syncSessionAction({ deviceId, action: 'delete_memory', memoryId })
      },

      clearMemories: () => {
        const { deviceId } = get()
        set({ memories: [] })
        syncSessionAction({ deviceId, action: 'clear_memories' })
      },

      logout: async () => {
        await logoutUser()
        const fresh = makeSession()
        set({
          user: null,
          sessions: [fresh],
          activeId: fresh.id,
          memories: [],
          gameStats: { chessWins: 0, rpsWins: 0, quizWins: 0 },
          draft: '',
          pendingAttachments: [],
          canvasOpen: false,
          activeCanvasId: null,
          typingFor: null,
          isFocusMode: false,
          lastError: null,
        })
      },

      acknowledgeSafety: () =>
        set((state) => ({
          sessions: state.sessions.map((s) =>
            s.id === state.activeId ? { ...s, safetyAcknowledged: true } : s
          ),
        })),

      setError: (message) => set({ lastError: message }),

      clearHistory: () => {
        const { deviceId } = get()
        const fresh = makeSession()
        set({
          sessions: [fresh],
          activeId: fresh.id,
          draft: '',
          typingFor: null,
          isFocusMode: false,
          lastError: null,
        })
        syncSessionAction({ deviceId, action: 'clear' })
      },

      hydrateFromServer: async (replace = false) => {
        const { deviceId } = get()
        if (!deviceId) return
        const remote = await fetchSyncedSessions(deviceId)
        if (!remote) return

        set((state) => {
          const remoteSessions = remote.sessions || []
          let nextSessions
          if (replace) {
            nextSessions = remoteSessions.length ? remoteSessions : [makeSession()]
          } else {
            const localById = new Map(state.sessions.map((s) => [s.id, s]))
            const merged = [...state.sessions]
            for (const rs of remoteSessions) {
              if (!localById.has(rs.id) && rs.messages?.length) {
                merged.push(rs)
              }
            }
            merged.sort((a, b) => b.updatedAt - a.updatedAt)
            nextSessions = merged.slice(0, 60)
          }

          const activeValid =
            state.activeId && nextSessions.some((s) => s.id === state.activeId)

          return {
            sessions: nextSessions,
            activeId: activeValid ? state.activeId : nextSessions[0]?.id ?? null,
            memories: Array.isArray(remote.memories) ? remote.memories : state.memories,
            gameStats: remote.gameStats
              ? {
                  chessWins: remote.gameStats.chessWins || 0,
                  rpsWins: remote.gameStats.rpsWins || 0,
                  quizWins: remote.gameStats.quizWins || 0,
                }
              : state.gameStats,
          }
        })
      },

      initAuthAndSync: async () => {
        const res = await fetchCurrentUser()
        if (res) {
          set({ user: res.user ?? null, authChecked: true })
          await get().hydrateFromServer(Boolean(res.user))
        } else {
          set({ authChecked: true })
          await get().hydrateFromServer(false)
        }
      },
    }),
    {
      name: STORAGE_KEY,
      version: 5,
      migrate: (persisted, version) => {
        if (persisted && typeof persisted === 'object' && version < 5) {
          const p = persisted as { prefs?: Partial<Preferences> }
          return {
            ...persisted,
            prefs: {
              ...(p.prefs || {}),
              plugins: {
                ...defaultPreferences.plugins,
                ...(p.prefs?.plugins || {}),
                browser: true,
              },
            },
          }
        }
        return persisted as AppState
      },
      partialize: (state) => ({
        deviceId: state.deviceId,
        sessions: state.sessions.slice(0, 60).map((s) => ({
          ...s,
          messages: s.messages.map((m) => {
            const clean = {
              ...m,
              streaming: undefined,
              streamStage: undefined,
            }
            return m.attachments?.length
              ? {
                  ...clean,
                  attachments: m.attachments.map((a) => ({
                    ...a,
                    dataUrl: a.dataUrl && a.dataUrl.length <= 120_000 ? a.dataUrl : undefined,
                  })),
                }
              : clean
          }),
        })),
        activeId: state.activeId,
        prefs: state.prefs,
        gameStats: state.gameStats,
        memories: state.memories,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return
        if (!state.deviceId) state.deviceId = uid()
        state.prefs = {
          ...defaultPreferences,
          ...state.prefs,
          plugins: {
            ...defaultPreferences.plugins,
            ...(state.prefs?.plugins || {}),
          },
        }
        state.gameStats = {
          chessWins: state.gameStats?.chessWins ?? 0,
          rpsWins: state.gameStats?.rpsWins ?? 0,
          quizWins: state.gameStats?.quizWins ?? 0,
        }
        state.memories = Array.isArray(state.memories) ? state.memories : []
        if (!state.sessions?.length) {
          const fresh = makeSession()
          state.sessions = [fresh]
          state.activeId = fresh.id
        } else if (!state.activeId || !state.sessions.some((s) => s.id === state.activeId)) {
          state.activeId = state.sessions[0].id
        }
      },
    }
  )
)

export function activeSession(state: AppState): ChatSession | null {
  return state.sessions.find((s) => s.id === state.activeId) ?? null
}

export function sessionToMarkdown(session: ChatSession): string {
  const lines = [
    `# ${session.title}`,
    '',
    `Exported ${new Date().toLocaleString()}`,
    '',
    ...session.messages.map((m) => {
      const who = m.role === 'user' ? 'You' : 'Ocita'
      return `**${who}** · ${new Date(m.at).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })}\n\n${m.content}\n`
    }),
  ]
  return lines.join('\n')
}
