import React from 'react'
import { motion } from 'framer-motion'
import { Copy, Check, Gamepad2, Wind } from 'lucide-react'
import { PresenceMark } from '@/components/Brand.jsx'
import { useAppStore } from '@/store/useAppStore.ts'
import { clockTime } from '@/lib/time.ts'
import { cn } from '@/lib/utils'

function Inline({ text }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`)/g)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <span key={i}>{part.slice(1, -1)}</span>
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={i}
          className="rounded-sm bg-[hsl(var(--ink))]/[0.07] px-1.5 py-0.5 font-mono text-[0.85em]"
        >
          {part.slice(1, -1)}
        </code>
      )
    }
    return <React.Fragment key={i}>{part}</React.Fragment>
  })
}

function RichText({ text }) {
  const blocks = text.split(/\n{2,}/)
  return (
    <>
      {blocks.map((block, blockIndex) => {
        const lines = block.split('\n')
        const isList = lines.every((line) => /^\s*[-•*]\s+/.test(line))
        if (isList) {
          return (
            <ul key={blockIndex} className="my-2 space-y-1.5 pl-4">
              {lines.map((line, i) => (
                <li key={i} className="relative list-none">
                  <span className="absolute -left-4 top-[0.65em] h-1 w-1 rounded-full bg-[hsl(var(--accent))]" />
                  <Inline text={line.replace(/^\s*[-•*]\s+/, '')} />
                </li>
              ))}
            </ul>
          )
        }
        return (
          <p key={blockIndex} className="message-prose">
            <Inline text={block} />
          </p>
        )
      })}
    </>
  )
}

function useTypewriter(text, enabled) {
  const glyphs = React.useMemo(() => Array.from(text), [text])
  const [count, setCount] = React.useState(enabled ? 0 : glyphs.length)

  React.useEffect(() => {
    if (!enabled) {
      setCount(glyphs.length)
      return
    }
    const duration = Math.min(1400, 420 + glyphs.length * 6)
    const start = performance.now()
    let frame
    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration)
      setCount(Math.floor(progress * glyphs.length))
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [glyphs, enabled])

  return enabled ? glyphs.slice(0, count).join('') : text
}

const GAME_NAMES = {
  chess: 'Chess',
  rps: 'Rock · Paper · Scissors',
  quiz: 'Quiz Duel',
}

export function MessageBubble({
  message,
  isLast,
  onSelectOption,
  onStartGame,
  onStartBreathing,
}) {
  const textSize = useAppStore((s) => s.prefs.textSize)
  const reduceMotion = useAppStore((s) => s.prefs.reduceMotion)
  const typingFor = useAppStore((s) => s.typingFor)
  const [copied, setCopied] = React.useState(false)
  const isUser = message.role === 'user'

  const fresh = Date.now() - message.at < 8000
  const animate = !isUser && isLast && fresh && !reduceMotion
  const revealed = useTypewriter(message.content, animate)
  const showTyping = animate && revealed.length < message.content.length

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      /* clipboard can be blocked; no action needed */
    }
  }

  const fontSize =
    textSize === 'sm' ? '0.875rem' : textSize === 'lg' ? '1.0625rem' : '0.9375rem'

  if (isUser) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="group flex justify-end"
      >
        <div className="max-w-[85%] md:max-w-[78%]">
          <div
            className="rounded-xl rounded-br-sm border border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--surface-2))] px-4 py-2.5 leading-relaxed text-ink"
            style={{ fontSize }}
          >
            <div className="message-prose">{message.content}</div>
          </div>
          <div className="mt-1.5 flex items-center justify-end gap-2 pr-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
            <span className="font-mono text-[0.75rem] tabular-nums text-muted-ink">
              {clockTime(message.at)}
            </span>
            <button
              type="button"
              onClick={copy}
              className="text-muted-ink transition-colors duration-150 hover:text-ink"
              aria-label="Copy message"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
              ) : (
                <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </div>
      </motion.div>
    )
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="group flex gap-3"
      aria-label="Ocita's message"
    >
      <span className="mt-0.5 text-[hsl(var(--accent))]/85">
        <PresenceMark size={24} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center gap-2">
          <span className="text-[0.8125rem] font-medium text-ink">Ocita</span>
          <span className="font-mono text-[0.75rem] tabular-nums text-muted-ink">
            {clockTime(message.at)}
          </span>
        </div>
        <div
          className="leading-[1.72] text-ink/95"
          style={{ fontSize }}
        >
          <RichText text={revealed} />
          {showTyping && (
            <span
              className="ml-0.5 inline-block h-[0.95em] w-[2px] translate-y-[0.1em] bg-[hsl(var(--accent))]"
              aria-hidden="true"
            />
          )}
        </div>

        {isLast && !showTyping && !typingFor && (
          <div className="mt-3 space-y-2">
            {Array.isArray(message.options) && message.options.length > 0 && (
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Suggested choices">
                {message.options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      if (/breathing|grounding/i.test(opt) && onStartBreathing) {
                        onStartBreathing()
                      } else if (/chess|game|distract/i.test(opt) && message.inviteGame && onStartGame) {
                        onStartGame(message.inviteGame)
                      } else {
                        onSelectOption?.(opt)
                      }
                    }}
                    className="pill"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}

            {(message.inviteGame || message.inviteBreathing) && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {message.inviteGame && GAME_NAMES[message.inviteGame] && (
                  <button
                    type="button"
                    onClick={() => onStartGame?.(message.inviteGame)}
                    className="press-scale inline-flex h-8 items-center gap-2 rounded-md bg-[hsl(var(--accent))] px-3 text-[0.8125rem] font-medium text-[hsl(var(--accent-foreground))] shadow-inset transition-opacity duration-150 hover:opacity-90"
                  >
                    <Gamepad2 className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                    <span>Play {GAME_NAMES[message.inviteGame]}</span>
                  </button>
                )}
                {message.inviteBreathing && (
                  <button
                    type="button"
                    onClick={() => onStartBreathing?.()}
                    className="inline-flex h-8 items-center gap-2 rounded-md border border-[hsl(var(--ink))]/[0.12] bg-[hsl(var(--card))] px-3 text-[0.8125rem] font-medium text-ink transition-colors duration-150 hover:border-[hsl(var(--ink))]/25 hover:bg-[hsl(var(--surface-2))]"
                  >
                    <Wind className="h-4 w-4 shrink-0 text-[hsl(var(--accent))]" strokeWidth={1.5} />
                    <span>1-min breathing pause</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <div
          className={cn(
            'mt-2 flex items-center gap-2 transition-opacity duration-150',
            showTyping
              ? 'opacity-0'
              : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
          )}
        >
          <button
            type="button"
            onClick={copy}
            className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[0.75rem] text-muted-ink transition-colors duration-150 hover:bg-[hsl(var(--ink))]/[0.05] hover:text-ink"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
            ) : (
              <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
    </motion.article>
  )
}

export default MessageBubble
