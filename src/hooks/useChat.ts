import { useCallback } from 'react'
import { useAppStore, type Mood } from '@/store/useAppStore.ts'
import { sendChatMessage } from '@/services/api.ts'
import { detectCrisis } from '@/lib/safety.ts'

const MAX_HISTORY = 24
const VALID_MOODS = new Set<Mood>(['calm', 'anxious', 'low', 'angry', 'hopeful', 'overwhelmed', 'okay'])
const YES_RE = /^(yes|yeah|yep|sure|ok|okay|let'?s play|let'?s do it|play|start)$/i

function historyFor(sessionId: string) {
  const state = useAppStore.getState()
  const session = state.sessions.find((s) => s.id === sessionId)
  return (session?.messages ?? [])
    .slice(-MAX_HISTORY)
    .map((m) => ({ role: m.role, content: m.content }))
}

async function requestReply(
  sessionId: string,
  lastUserMessageId: string | undefined,
  crisis: boolean,
  severe: boolean
) {
  const state = useAppStore.getState()
  const session = state.sessions.find((s) => s.id === sessionId)
  if (!session) return

  state.setTypingFor(sessionId)
  state.setError(null)

  try {
    const res = await sendChatMessage({
      messages: historyFor(sessionId),
      deviceId: state.deviceId,
      sessionId,
      sessionTitle: session.title,
      lastUserMessageId,
      mood: session.mood,
      pacing: state.prefs.pacing,
      messageLength: state.prefs.messageLength,
      crisis,
      severe,
    })

    const nextMood =
      res.mood && VALID_MOODS.has(res.mood as Mood) ? (res.mood as Mood) : session.mood
    if (nextMood && nextMood !== session.mood) {
      useAppStore.getState().setMoodFor(sessionId, nextMood)
    }

    if (res.memories) {
      useAppStore.getState().setMemories(res.memories)
    }

    useAppStore.getState().addMessage(sessionId, {
      role: 'assistant',
      content: res.reply,
      mood: nextMood,
      options: res.options?.length ? res.options : undefined,
      inviteGame: res.inviteGame && res.inviteGame !== 'none' ? res.inviteGame : undefined,
      inviteBreathing: Boolean(res.inviteBreathing),
    })
  } catch (error) {
    useAppStore.getState().setError(
      (error as Error)?.message || 'Ocita could not answer right now.'
    )
  } finally {
    useAppStore.getState().setTypingFor(null)
  }
}

export function useChat() {
  const send = useCallback(async (raw: string) => {
    const text = raw.trim()
    if (!text) return

    const store = useAppStore.getState()
    if (store.typingFor) return

    let sessionId = store.activeId
    if (!sessionId || !store.sessions.some((s) => s.id === sessionId)) {
      sessionId = store.createSession()
    }

    const currentSession = useAppStore.getState().sessions.find((s) => s.id === sessionId)
    const lastAssistant = [...(currentSession?.messages ?? [])]
      .reverse()
      .find((m) => m.role === 'assistant')

    const { detected, severe } = detectCrisis(text)
    const userMsgId = useAppStore.getState().addMessage(sessionId, {
      role: 'user',
      content: text,
      crisis: detected,
    })
    useAppStore.getState().setDraft('')

    // If Ocita invited a game in the previous message and the student says yes, launch it right away!
    if (!detected && lastAssistant?.inviteGame && YES_RE.test(text)) {
      const gameLabel =
        lastAssistant.inviteGame === 'chess'
          ? 'Chess'
          : lastAssistant.inviteGame === 'rps'
            ? 'Rock · Paper · Scissors'
            : 'Quiz Duel'
      useAppStore.getState().addMessage(sessionId, {
        role: 'assistant',
        content: `Opening ${gameLabel} for us now. Take your time—no pressure.`,
        mood: currentSession?.mood ?? null,
      })
      useAppStore.getState().setGamesOpen(true, lastAssistant.inviteGame)
      return
    }

    await requestReply(sessionId, userMsgId, detected, severe)
  }, [])

  const retry = useCallback(async () => {
    const store = useAppStore.getState()
    if (!store.activeId || store.typingFor) return
    const session = store.sessions.find((s) => s.id === store.activeId)
    if (!session?.messages.length) return

    const lastUser = [...session.messages].reverse().find((m) => m.role === 'user')
    const { detected, severe } = lastUser
      ? detectCrisis(lastUser.content)
      : { detected: false, severe: false }

    await requestReply(session.id, lastUser?.id, detected, severe)
  }, [])

  return { send, retry }
}
