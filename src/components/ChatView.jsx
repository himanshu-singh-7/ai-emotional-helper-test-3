import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, RotateCcw, X } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore.ts'
import { useChat } from '@/hooks/useChat.ts'
import { MessageBubble } from '@/components/MessageBubble.jsx'
import { EmptyState } from '@/components/EmptyState.jsx'
import { PresenceMark } from '@/components/Brand.jsx'

function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="flex items-center gap-3"
      aria-live="polite"
    >
      <span className="text-[hsl(var(--accent))]/80">
        <PresenceMark size={26} animated={false} />
      </span>
      <div className="flex items-center gap-2.5 rounded-full border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--card))]/45 px-3.5 py-2">
        <span className="flex items-center gap-1" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--accent))]/80"
              style={{
                animation: 'dot 1.25s ease-in-out infinite',
                animationDelay: `${i * 0.16}s`,
              }}
            />
          ))}
        </span>
        <span className="text-[0.74rem] text-soft">Ocita is sitting with that</span>
      </div>
    </motion.div>
  )
}

function ErrorBanner() {
  const error = useAppStore((s) => s.lastError)
  const setError = useAppStore((s) => s.setError)
  const { retry } = useChat()

  if (!error) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-start gap-3 rounded-2xl border border-[hsl(var(--danger))]/25 bg-[hsl(var(--danger))]/[0.05] px-4 py-3"
      role="alert"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--danger))]" />
      <div className="min-w-0 flex-1">
        <p className="text-[0.82rem] text-ink">Ocita could not answer just now.</p>
        <p className="mt-0.5 text-[0.74rem] leading-relaxed text-soft">
          {error} This is a connection problem, not something you did.
        </p>
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={retry}
            className="inline-flex items-center gap-1.5 rounded-full bg-[hsl(var(--ink))]/[0.08] px-3 py-1.5 text-[0.72rem] font-medium text-ink hover:bg-[hsl(var(--ink))]/[0.12]"
          >
            <RotateCcw className="h-3 w-3" /> Try again
          </button>
          <button
            type="button"
            onClick={() => setError(null)}
            className="rounded-full px-3 py-1.5 text-[0.72rem] text-soft hover:text-ink"
          >
            Dismiss
          </button>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setError(null)}
        className="text-soft hover:text-ink"
        aria-label="Dismiss error"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </motion.div>
  )
}

function QuickFollowUps({ onPick }) {
  const suggestions = [
    'Give me an honest take, gently',
    'Help me pick one tiny step',
    'Just sit with this a minute',
  ]
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-wrap gap-1.5 pl-9 pt-1"
      aria-label="Quick replies"
    >
      {suggestions.map((text) => (
        <button
          key={text}
          type="button"
          onClick={() => onPick(text)}
          className="pill hover:border-[hsl(var(--accent))]/40"
        >
          {text}
        </button>
      ))}
    </motion.div>
  )
}

export function ChatView() {
  const session = useAppStore((s) => s.sessions.find((x) => x.id === s.activeId))
  const typingFor = useAppStore((s) => s.typingFor)
  const activeId = useAppStore((s) => s.activeId)
  const isFocusMode = useAppStore((s) => s.isFocusMode)
  const reduceMotion = useAppStore((s) => s.prefs.reduceMotion)
  const { send } = useChat()
  const endRef = React.useRef(null)
  const hasMounted = React.useRef(false)

  const messages = session?.messages ?? []
  const shown = isFocusMode ? messages.slice(-8) : messages
  const isTyping = typingFor && typingFor === activeId
  const lastMessage = shown[shown.length - 1]
  const showQuickReplies =
    !isTyping &&
    lastMessage?.role === 'assistant' &&
    !session?.messages.some((m) => m.crisis)

  React.useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true
      endRef.current?.scrollIntoView({ block: 'end' })
      return
    }
    endRef.current?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'end',
    })
  }, [messages.length, isTyping, activeId, reduceMotion])

  return (
    <div
      className="overlay-scroll relative z-10 flex-1 overflow-y-auto"
      role="log"
      aria-live="polite"
      aria-label="Conversation with Ocita"
    >
      <div className="mx-auto flex min-h-full max-w-chat flex-col px-4 py-7 md:px-6 md:py-9">
        {messages.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="space-y-7">
            {isFocusMode && messages.length > shown.length && (
              <p className="text-center text-[0.7rem] text-soft/70">
                Focus mode covers the earlier notes.
              </p>
            )}
            <AnimatePresence initial={false}>
              {shown.map((message, index) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  isLast={index === shown.length - 1}
                />
              ))}
            </AnimatePresence>
            {showQuickReplies && <QuickFollowUps onPick={send} />}
          </div>
        )}

        <div className="mt-6 space-y-4">
          <AnimatePresence>{isTyping && <TypingIndicator />}</AnimatePresence>
          <ErrorBanner />
        </div>

        <div ref={endRef} className="h-4 shrink-0" />
      </div>
    </div>
  )
}

export default ChatView
