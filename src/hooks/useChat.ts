import { useCallback } from 'react'
import { useAppStore, type Mood } from '@/store/useAppStore.ts'
import { ChatError, sendChatMessage, type AttachmentPayload } from '@/services/api.ts'
import { buildOfflineContinuation } from '@/lib/offlineResponder.ts'
import { detectCrisis } from '@/lib/safety.ts'
import type { ChatAttachment } from '@/lib/files.ts'

const MAX_HISTORY = 24
const VALID_MOODS = new Set<Mood>(['calm', 'anxious', 'low', 'angry', 'hopeful', 'overwhelmed', 'okay'])
const YES_RE = /^(yes|yeah|yep|sure|ok|okay|let'?s play|let'?s do it|play|start)$/i

function historyFor(sessionId: string, beforeMessageId?: string) {
  const state = useAppStore.getState()
  const session = state.sessions.find((s) => s.id === sessionId)
  let list = session?.messages ?? []
  if (beforeMessageId) {
    const idx = list.findIndex((m) => m.id === beforeMessageId)
    if (idx !== -1) list = list.slice(0, idx)
  }
  return list.slice(-MAX_HISTORY).map((m) => ({ role: m.role, content: m.content }))
}

function toAttachmentPayloads(attachments: ChatAttachment[]): AttachmentPayload[] {
  return attachments.map((a) => ({
    name: a.name,
    kind: a.kind,
    mimeType: a.mimeType,
    dataUrl: a.dataUrl,
    text: a.text,
  }))
}

async function requestReply(
  sessionId: string,
  lastUserMessageId: string | undefined,
  crisis: boolean,
  severe: boolean,
  attachments: ChatAttachment[] = [],
  replaceMessageId?: string
) {
  const state = useAppStore.getState()
  const session = state.sessions.find((s) => s.id === sessionId)
  if (!session) return

  state.setTypingFor(sessionId)
  state.setError(null)

  let streamMsgId: string | null = replaceMessageId ?? null
  let accThinking = ''
  let accReply = ''

  if (streamMsgId) {
    useAppStore.getState().updateMessage(sessionId, streamMsgId, {
      content: '',
      thinking: '',
      streaming: true,
      streamStage: 'thinking',
      streamed: true,
      offlineFallback: false,
    })
  }

  const ensureStreamMessage = (stage: 'thinking' | 'writing' | 'canvas') => {
    if (streamMsgId) return streamMsgId
    streamMsgId = useAppStore.getState().addMessage(sessionId, {
      role: 'assistant',
      content: '',
      thinking: '',
      mood: session.mood,
      streaming: true,
      streamStage: stage,
      streamed: true,
    })
    return streamMsgId
  }

  const requestPayload = {
    messages: historyFor(sessionId, replaceMessageId),
    attachments: attachments.length ? toAttachmentPayloads(attachments) : undefined,
    deviceId: state.deviceId,
    sessionId,
    sessionTitle: session.title,
    lastUserMessageId,
    mood: session.mood,
    pacing: state.prefs.pacing,
    messageLength: state.prefs.messageLength,
    crisis,
    severe,
  }

  try {
    const res = await sendChatMessage(requestPayload, {
      onStatus: (stage) => {
        if (stage === 'canvas') {
          const id = ensureStreamMessage('canvas')
          useAppStore.getState().updateMessage(sessionId, id, { streamStage: 'canvas' })
        }
      },
      onThinking: (delta) => {
        accThinking += delta
        const id = ensureStreamMessage('thinking')
        useAppStore.getState().updateMessage(sessionId, id, {
          thinking: accThinking,
          streamStage: 'thinking',
        })
      },
      onReply: (delta) => {
        accReply += delta
        const id = ensureStreamMessage('writing')
        useAppStore.getState().updateMessage(sessionId, id, {
          content: accReply,
          streamStage: 'writing',
        })
      },
    })

    const nextMood =
      res.mood && VALID_MOODS.has(res.mood as Mood) ? (res.mood as Mood) : session.mood
    if (nextMood && nextMood !== session.mood) {
      useAppStore.getState().setMoodFor(sessionId, nextMood)
    }

    if (res.memories) {
      useAppStore.getState().setMemories(res.memories)
    }

    const finalPatch = {
      content: res.reply,
      thinking: res.thinking || (accThinking.trim() || undefined),
      mood: nextMood,
      options: res.options?.length ? res.options : undefined,
      inviteGame: res.inviteGame && res.inviteGame !== 'none' ? res.inviteGame : undefined,
      inviteBreathing: Boolean(res.inviteBreathing),
      artifact: res.artifact ?? null,
      streaming: false,
      streamStage: undefined,
      offlineFallback: false,
    }

    if (streamMsgId) {
      useAppStore.getState().updateMessage(sessionId, streamMsgId, finalPatch)
    } else {
      useAppStore.getState().addMessage(sessionId, {
        role: 'assistant',
        ...finalPatch,
      })
    }

    if (res.artifact) {
      useAppStore.getState().openCanvas(res.artifact.id)
    }
  } catch (error) {
    // Require auth/validation failures cleanly; for network/server dropouts keep the user working seamlessly.
    if (error instanceof ChatError && (error.kind === 'auth' || error.kind === 'bad_request')) {
      if (streamMsgId) {
        useAppStore.getState().updateMessage(sessionId, streamMsgId, {
          streaming: false,
          streamStage: undefined,
        })
      }
      useAppStore.getState().setError(error.message)
      return
    }

    const fallback = buildOfflineContinuation(requestPayload, attachments)
    const nextMood =
      fallback.mood && VALID_MOODS.has(fallback.mood as Mood)
        ? (fallback.mood as Mood)
        : session.mood

    const fallbackPatch = {
      content: fallback.reply,
      thinking: fallback.thinking,
      mood: nextMood,
      options: fallback.options?.length ? fallback.options : undefined,
      inviteGame:
        fallback.inviteGame && fallback.inviteGame !== 'none' ? fallback.inviteGame : undefined,
      inviteBreathing: Boolean(fallback.inviteBreathing),
      artifact: fallback.artifact ?? null,
      streaming: false,
      streamStage: undefined,
      offlineFallback: true,
    }

    if (streamMsgId) {
      useAppStore.getState().updateMessage(sessionId, streamMsgId, fallbackPatch)
    } else {
      useAppStore.getState().addMessage(sessionId, {
        role: 'assistant',
        ...fallbackPatch,
      })
    }

    if (fallback.artifact) {
      useAppStore.getState().openCanvas(fallback.artifact.id)
    }
    useAppStore.getState().setError(null)
  } finally {
    useAppStore.getState().setTypingFor(null)
  }
}

export function useChat() {
  const send = useCallback(async (raw: string, explicitAttachments?: ChatAttachment[]) => {
    const store = useAppStore.getState()
    if (store.typingFor) return

    const attachments = explicitAttachments ?? store.pendingAttachments
    const typedText = raw.trim()
    if (!typedText && attachments.length === 0) return

    const text =
      typedText ||
      (attachments.length === 1
        ? `Attached ${attachments[0].name}`
        : `Attached ${attachments.length} files`)

    let sessionId = store.activeId
    if (!sessionId || !store.sessions.some((s) => s.id === sessionId)) {
      sessionId = store.createSession()
    }

    const currentSession = useAppStore.getState().sessions.find((s) => s.id === sessionId)
    const lastAssistant = [...(currentSession?.messages ?? [])]
      .reverse()
      .find((m) => m.role === 'assistant')

    const combinedForSafety = [text, ...attachments.map((a) => a.text || '')]
      .filter(Boolean)
      .join('\n')
    const { detected, severe } = detectCrisis(combinedForSafety)

    const userMsgId = useAppStore.getState().addMessage(sessionId, {
      role: 'user',
      content: text,
      crisis: detected,
      attachments: attachments.length
        ? attachments.map((a) => ({
            id: a.id,
            name: a.name,
            kind: a.kind,
            mimeType: a.mimeType,
            size: a.size,
            dataUrl: a.dataUrl,
            pageCount: a.pageCount,
          }))
        : undefined,
    })
    useAppStore.getState().setDraft('')
    useAppStore.getState().clearPendingAttachments()

    // If Ocita invited a game in the previous message and the student says yes, launch it right away!
    if (!detected && !attachments.length && lastAssistant?.inviteGame && YES_RE.test(text)) {
      const gameLabel =
        lastAssistant.inviteGame === 'chess'
          ? 'Chess'
          : lastAssistant.inviteGame === 'rps'
            ? 'Rock · Paper · Scissors'
            : 'Quiz Duel'
      useAppStore.getState().addMessage(sessionId, {
        role: 'assistant',
        content: `Opening ${gameLabel} for us now. Take your time — no pressure.`,
        mood: currentSession?.mood ?? null,
      })
      useAppStore.getState().setGamesOpen(true, lastAssistant.inviteGame)
      return
    }

    await requestReply(sessionId, userMsgId, detected, severe, attachments)
  }, [])

  const retry = useCallback(async (replaceMessageId?: string) => {
    const store = useAppStore.getState()
    if (!store.activeId || store.typingFor) return
    const session = store.sessions.find((s) => s.id === store.activeId)
    if (!session?.messages.length) return

    let targetMsgs = session.messages
    if (replaceMessageId) {
      const idx = session.messages.findIndex((m) => m.id === replaceMessageId)
      if (idx > 0) targetMsgs = session.messages.slice(0, idx)
    }

    const lastUser = [...targetMsgs].reverse().find((m) => m.role === 'user')
    const screened = lastUser
      ? detectCrisis(lastUser.content)
      : { detected: false, severe: false }
    const detected = Boolean(lastUser?.crisis || screened.detected)
    const severe = detected && screened.severe

    await requestReply(session.id, lastUser?.id, detected, severe, [], replaceMessageId)
  }, [])

  return { send, retry }
}
