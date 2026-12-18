import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, RotateCcw, X } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore.ts'
import { useChat } from '@/hooks/useChat.ts'
import { MessageBubble } from '@/components/MessageBubble.jsx'
import { EmptyState } from '@/components/EmptyState.jsx'
import { PresenceMark } from '@/components/Brand.jsx'
import { EASE_OUT } from '@/lib/motion.ts'

function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2, ease: EASE_OUT }}
      className="flex items-center gap-3"
      aria-live="polite"
    >
      <span className="text-[hsl(var(--accent))]/80">
        <PresenceMark size={24} alive />
      </span>
      <div className="flex items-center gap-2.5 rounded-lg border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--card))] px-3 py-1.5">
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
        <span className="text-[0.75rem] text-soft">Sitting with that</span>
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
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: EASE_OUT }}
      className="flex items-start gap-3 rounded-lg border border-[hsl(var(--danger))]/30 bg-[hsl(var(--danger))]/[0.06] px-4 py-3"
      role="alert"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--danger))]" strokeWidth={1.5} />
      <div className="min-w-0 flex-1">
        <p className="text-[0.8125rem] font-medium text-ink">Ocita could not answer just now</p>
        <p className="mt-0.5 text-[0.75rem] leading-relaxed text-soft">
          {error} This is a connection issue, not something you did.
        </p>
        <div className="mt-2.5 flex gap-2">
          <button
            type="button"
            onClick={retry}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[hsl(var(--ink))]/[0.08] px-3 text-[0.75rem] font-medium text-ink transition-colors duration-150 hover:bg-[hsl(var(--ink))]/[0.14]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Try again</span>
          </button>
          <button
            type="button"
            onClick={() => setError(null)}
            className="h-8 rounded-md px-3 text-[0.75rem] text-soft transition-colors duration-150 hover:text-ink"
          >
            Dismiss
          </button>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setError(null)}
        className="text-muted-ink transition-colors duration-150 hover:text-ink"
        aria-label="Dismiss error"
      >
        <X className="h-4 w-4" strokeWidth={1.5} />
      </button>
    </motion.div>
  )
}

export function ChatView() {
  const session = useAppStore((s) => s.sessions.find((x) => x.id === s.activeId))
  const typingFor = useAppStore((s) => s.typingFor)
  const activeId = useAppStore((s) => s.activeId)
  const isFocusMode = useAppStore((s) => s.isFocusMode)
  const reduceMotion = useAppStore((s) => s.prefs.reduceMotion)
  const setGamesOpen = useAppStore((s) => s.setGamesOpen)
  const setBreathing = useAppStore((s) => s.setBreathing)
  const openCanvas = useAppStore((s) => s.openCanvas)
  const { send, retry } = useChat()
  const endRef = React.useRef(null)
  const hasMounted = React.useRef(false)

  const messages = session?.messages ?? []
  const shown = isFocusMode ? messages.slice(-8) : messages
  const lastShown = shown[shown.length - 1]
  const isTyping = Boolean(
    typingFor && typingFor === activeId && !(lastShown?.role === 'assistant' && lastShown?.streaming)
  )

  React.useEffect(() => {
    if (messages.length === 0) return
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
      <div className="mx-auto flex min-h-full max-w-chat flex-col px-4 py-3 sm:py-6 md:px-6 md:py-8">
        {messages.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="space-y-6">
            {isFocusMode && messages.length > shown.length && (
              <p className="text-center text-[0.75rem] text-muted-ink">
                Focus mode hides earlier messages
              </p>
            )}
            <AnimatePresence initial={false}>
              {shown.map((message, index) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  isLast={index === shown.length - 1}
                  onSelectOption={send}
                  onStartGame={(game) => setGamesOpen(true, game)}
                  onStartBreathing={() => setBreathing(true)}
                  onOpenArtifact={(artifactId) => openCanvas(artifactId)}
                  onRetryTurn={() => retry(message.id)}
                />
              ))}
            </AnimatePresence>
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
