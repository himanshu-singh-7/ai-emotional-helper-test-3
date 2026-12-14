import { useCallback } from 'react'
import { useAppStore } from '@/store/useAppStore.ts'
import { sendChatMessage } from '@/services/api.ts'
import { detectCrisis } from '@/lib/safety.ts'

const MAX_HISTORY = 24

function historyFor(sessionId: string) {
  const state = useAppStore.getState()
  const session = state.sessions.find((s) => s.id === sessionId)
  return (session?.messages ?? [])
    .slice(-MAX_HISTORY)
    .map((m) => ({ role: m.role, content: m.content }))
}

async function requestReply(sessionId: string, crisis: boolean, severe: boolean) {
  const state = useAppStore.getState()
  const session = state.sessions.find((s) => s.id === sessionId)
  if (!session) return

  state.setTypingFor(sessionId)
  state.setError(null)

  try {
    const reply = await sendChatMessage({
      messages: historyFor(sessionId),
      mood: session.mood,
      pacing: state.prefs.pacing,
      messageLength: state.prefs.messageLength,
      supportMode: state.prefs.supportMode,
      crisis,
      severe,
    })
    useAppStore.getState().addMessage(sessionId, {
      role: 'assistant',
      content: reply,
      mood: session.mood,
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

    const { detected, severe } = detectCrisis(text)
    useAppStore.getState().addMessage(sessionId, {
      role: 'user',
      content: text,
      crisis: detected,
    })
    useAppStore.getState().setDraft('')

    await requestReply(sessionId, detected, severe)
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

    await requestReply(session.id, detected, severe)
  }, [])

  return { send, retry }
}
