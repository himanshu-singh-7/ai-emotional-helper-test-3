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
      return (
        <em key={i} className="italic">
          {part.slice(1, -1)}
        </em>
      )
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={i} className="rounded bg-[hsl(var(--ink))]/[0.06] px-1 py-0.5 font-mono text-[0.85em]">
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
                  <span className="absolute -left-4 top-[0.62em] h-1 w-1 rounded-full bg-[hsl(var(--accent))]" />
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
  const [count, setCount] = React.useState(enabled ? 0 : text.length)

  React.useEffect(() => {
    if (!enabled) {
      setCount(text.length)
      return
    }
    const duration = Math.min(1600, 500 + text.length * 7)
    const start = performance.now()
    let frame
    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration)
      setCount(Math.floor(progress * text.length))
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [text, enabled])

  return enabled ? text.slice(0, count) : text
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
    textSize === 'sm' ? '0.9rem' : textSize === 'lg' ? '1.06rem' : '0.97rem'

  if (isUser) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="group flex justify-end"
      >
        <div className="max-w-[86%] md:max-w-[80%]">
          <div
            className="rounded-[1.15rem] rounded-br-[0.45rem] border border-[hsl(var(--accent))]/[0.22] bg-[hsl(var(--accent))]/[0.11] px-4 py-2.5 leading-relaxed text-ink"
            style={{ fontSize }}
          >
            <div className="message-prose">{message.content}</div>
          </div>
          <div className="mt-1.5 flex items-center justify-end gap-2 pr-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
            <span className="font-mono text-[0.62rem] text-soft">{clockTime(message.at)}</span>
            <button
              type="button"
              onClick={copy}
              className="text-soft transition-colors hover:text-ink"
              aria-label="Copy message"
            >
              {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            </button>
          </div>
        </div>
      </motion.div>
    )
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="group flex gap-3"
      aria-label="Ocita's message"
    >
      <span className="mt-0.5 text-[hsl(var(--accent))]/80">
        <PresenceMark size={26} animated={false} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex items-center gap-2">
          <span className="text-[0.72rem] font-medium text-soft">Ocita</span>
          <span className="font-mono text-[0.62rem] text-soft/60">{clockTime(message.at)}</span>
        </div>
        <div
          className="leading-[1.78]"
          style={{ fontSize, color: 'hsl(var(--ink) / 0.92)' }}
        >
          <RichText text={revealed} />
          {showTyping && (
            <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[0.12em] animate-pulse bg-[hsl(var(--accent))]" />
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
                    className="pill border-[hsl(var(--accent))]/30 bg-[hsl(var(--accent))]/[0.08] text-ink hover:border-[hsl(var(--accent))]/60 hover:bg-[hsl(var(--accent))]/[0.16]"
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
                    className="inline-flex items-center gap-1.5 rounded-full bg-[hsl(var(--accent))] px-3.5 py-1.5 text-[0.76rem] font-medium text-[hsl(var(--accent-foreground))] shadow-soft transition-transform active:scale-95"
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    Yes, play {GAME_NAMES[message.inviteGame]}
                  </button>
                )}
                {message.inviteBreathing && (
                  <button
                    type="button"
                    onClick={() => onStartBreathing?.()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[hsl(var(--accent))]/35 bg-[hsl(var(--accent))]/[0.1] px-3.5 py-1.5 text-[0.76rem] font-medium text-ink transition-colors hover:bg-[hsl(var(--accent))]/[0.18]"
                  >
                    <Wind className="h-3.5 w-3.5 text-[hsl(var(--accent))]" />
                    Take a 1-min breathing pause
                  </button>
                )}
              </div>
            )}
          </div>
        )}
        <div
          className={cn(
            'mt-2 flex items-center gap-2 transition-opacity',
            showTyping ? 'opacity-0' : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
          )}
        >
          <button
            type="button"
            onClick={copy}
            className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[0.68rem] text-soft transition-colors hover:bg-[hsl(var(--ink))]/5 hover:text-ink"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
    </motion.article>
  )
}

export default MessageBubble
