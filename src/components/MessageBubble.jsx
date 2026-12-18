import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowUpRight,
  Brain,
  Check,
  ChevronRight,
  Clapperboard,
  Copy,
  FileText,
  Gamepad2,
  Globe,
  ListChecks,
  Presentation,
  RotateCcw,
  Sparkles,
  WifiOff,
  Wind,
} from 'lucide-react'
import { PresenceMark } from '@/components/Brand.jsx'
import { OpenUIRenderer } from '@/components/OpenUIRenderer.jsx'
import { useAppStore } from '@/store/useAppStore.ts'
import { clockTime } from '@/lib/time.ts'
import { formatFileSize } from '@/lib/files.ts'
import { ACCORDION_MOTION, EASE_OUT } from '@/lib/motion.ts'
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
  onOpenArtifact,
  onRetryTurn,
}) {
  const textSize = useAppStore((s) => s.prefs.textSize)
  const reduceMotion = useAppStore((s) => s.prefs.reduceMotion)
  const typingFor = useAppStore((s) => s.typingFor)
  const activeCanvasId = useAppStore((s) => s.activeCanvasId)
  const canvasOpen = useAppStore((s) => s.canvasOpen)
  const [copied, setCopied] = React.useState(false)
  const [thinkingOpen, setThinkingOpen] = React.useState(false)
  const isUser = message.role === 'user'

  const fresh = Date.now() - message.at < 8000
  const animate = !isUser && isLast && fresh && !reduceMotion && !message.streamed && !message.streaming
  const revealed = useTypewriter(message.content, animate)
  const showTyping = Boolean(message.streaming) || (animate && revealed.length < message.content.length)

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
        transition={{ duration: 0.28, ease: EASE_OUT }}
        className="group flex justify-end"
      >
        <div className="max-w-[85%] md:max-w-[78%]">
          <div
            className="rounded-xl rounded-br-sm border border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--surface-2))] px-4 py-2.5 leading-relaxed text-ink"
            style={{ fontSize }}
          >
            {Array.isArray(message.attachments) && message.attachments.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-2">
                {message.attachments.map((att) =>
                  att.kind === 'image' && att.dataUrl ? (
                    <div
                      key={att.id || att.name}
                      className="overflow-hidden rounded-lg border border-[hsl(var(--ink))]/10 bg-[hsl(var(--card))]"
                    >
                      <img
                        src={att.dataUrl}
                        alt={att.name}
                        className="max-h-40 max-w-[220px] object-cover"
                      />
                    </div>
                  ) : (
                    <div
                      key={att.id || att.name}
                      className="inline-flex items-center gap-2 rounded-lg border border-[hsl(var(--ink))]/10 bg-[hsl(var(--card))] px-2.5 py-1.5 text-[0.75rem]"
                    >
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--accent))]" strokeWidth={1.6} />
                      <span className="max-w-[160px] truncate font-medium text-ink">{att.name}</span>
                      {att.size ? (
                        <span className="font-mono text-[0.6875rem] text-muted-ink">
                          {formatFileSize(att.size)}
                        </span>
                      ) : null}
                    </div>
                  )
                )}
              </div>
            )}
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
      transition={{ duration: 0.32, ease: EASE_OUT }}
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

        {(Boolean(message.thinking) || (message.streaming && message.streamStage === 'thinking')) && (
          <div className="mb-2">
            <button
              type="button"
              onClick={() => setThinkingOpen((v) => !v)}
              aria-expanded={thinkingOpen}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[0.75rem] transition-colors',
                thinkingOpen
                  ? 'border-[hsl(var(--accent))]/35 bg-[hsl(var(--accent))]/[0.08] text-ink'
                  : 'border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--surface-2))] text-soft hover:border-[hsl(var(--ink))]/20 hover:text-ink'
              )}
            >
              <Brain className="h-3.5 w-3.5 text-[hsl(var(--accent))]" strokeWidth={1.6} />
              <span>
                {message.streaming && message.streamStage === 'thinking'
                  ? 'Thinking…'
                  : 'Thinking'}
              </span>
              <motion.span
                animate={{ rotate: thinkingOpen ? 90 : 0 }}
                transition={{ duration: 0.16, ease: EASE_OUT }}
                className="inline-flex shrink-0"
              >
                <ChevronRight className="h-3.5 w-3.5 opacity-70" />
              </motion.span>
            </button>

            <AnimatePresence initial={false}>
              {thinkingOpen && message.thinking && (
                <motion.div
                  {...ACCORDION_MOTION}
                  className="overflow-hidden"
                >
                  <div className="mt-1.5 rounded-lg border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))]/75 px-3 py-2.5 text-[0.78rem] leading-relaxed text-soft">
                    <pre className="whitespace-pre-wrap font-sans">{message.thinking}</pre>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {message.streaming && message.streamStage === 'canvas' && (
          <div className="mb-2 inline-flex items-center gap-2 rounded-md border border-[hsl(var(--accent))]/30 bg-[hsl(var(--accent))]/[0.08] px-2.5 py-1 text-[0.75rem] text-ink">
            <Sparkles className="h-3.5 w-3.5 animate-pulse text-[hsl(var(--accent))]" />
            <span>Building Canvas artifact…</span>
          </div>
        )}

        {(Boolean(revealed) || !message.streaming || message.streamStage === 'writing') && (
          <div
            className="leading-[1.72] text-ink/95"
            style={{ fontSize }}
          >
            <RichText text={revealed} />
            {showTyping && (
              <motion.span
                animate={reduceMotion ? undefined : { opacity: [1, 0.25, 1] }}
                transition={
                  reduceMotion
                    ? undefined
                    : { duration: 0.9, repeat: Infinity, ease: 'easeInOut' }
                }
                className="ml-0.5 inline-block h-[0.95em] w-[2px] translate-y-[0.1em] bg-[hsl(var(--accent))]"
                aria-hidden="true"
              />
            )}
          </div>
        )}

        {message.openui && !showTyping && (
          <OpenUIRenderer
            ast={message.openui}
            onPrompt={onSelectOption}
            onBreathing={onStartBreathing}
          />
        )}

        {message.artifact && !showTyping && (
          <button
            type="button"
            data-artifact-card="true"
            onClick={() => onOpenArtifact?.(message.artifact.id)}
            className={cn(
              'press-scale group/artifact mt-3 flex w-full max-w-md flex-col gap-2.5 rounded-xl border p-3.5 text-left transition-colors duration-150',
              canvasOpen && activeCanvasId === message.artifact.id
                ? 'border-[hsl(var(--accent))]/50 bg-[hsl(var(--accent))]/[0.08]'
                : 'border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] hover:border-[hsl(var(--ink))]/22 hover:bg-[hsl(var(--surface-2))]'
            )}
          >
            <div className="flex w-full items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[hsl(var(--accent))]/14 text-[hsl(var(--accent))]">
                {message.artifact.type === 'presentation' ? (
                  <Presentation className="h-4 w-4" strokeWidth={1.65} />
                ) : message.artifact.type === 'video' ? (
                  <Clapperboard className="h-4 w-4" strokeWidth={1.65} />
                ) : message.artifact.type === 'browser' ? (
                  <Globe className="h-4 w-4" strokeWidth={1.65} />
                ) : (
                  <ListChecks className="h-4 w-4" strokeWidth={1.65} />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.875rem] font-medium text-ink">
                  {message.artifact.title}
                </p>
                <p className="text-[0.75rem] text-soft">
                  {message.artifact.type === 'presentation'
                    ? `Smart Slides · ${message.artifact.slides?.length || 0} slides`
                    : message.artifact.type === 'video'
                      ? (() => {
                          const sec =
                            message.artifact.scenes?.reduce((a, s) => a + (Number(s.duration) || 5), 0) || 0
                          const durLabel =
                            sec >= 60
                              ? `${Math.floor(sec / 60)}m ${String(sec % 60).padStart(2, '0')}s`
                              : `${sec}s`
                          return `Video Studio · ${message.artifact.scenes?.length || 0} scenes · ${durLabel}`
                        })()
                      : message.artifact.type === 'browser'
                        ? `Live Browser · ${message.artifact.currentUrl ? message.artifact.currentUrl.replace(/^https?:\/\//, '').slice(0, 32) : 'Ready'}`
                        : `Interactive Quiz · ${message.artifact.questions?.length || 0} questions`}
                  {message.artifact.incomplete ? ' · Partial saved' : ''}
                </p>
              </div>
              <span
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-[0.75rem] font-medium',
                  canvasOpen && activeCanvasId === message.artifact.id
                    ? 'border-[hsl(var(--accent))]/40 bg-[hsl(var(--accent))]/12 text-[hsl(var(--accent))]'
                    : 'border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))] text-ink'
                )}
              >
                {canvasOpen && activeCanvasId === message.artifact.id ? (
                  <>
                    <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--accent))]" />
                    <span>Viewing</span>
                  </>
                ) : (
                  <>
                    <span>Open</span>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 transition-transform duration-150 group-hover/artifact:translate-x-0.5 group-hover/artifact:-translate-y-0.5"
                      strokeWidth={1.6}
                    />
                  </>
                )}
              </span>
            </div>

            {/* Manus-style Artifact Filmstrip Preview */}
            {message.artifact.type === 'video' && Array.isArray(message.artifact.scenes) && message.artifact.scenes.length > 0 && (
              <div className="flex flex-wrap gap-1 border-t border-[hsl(var(--ink))]/[0.07] pt-2">
                {message.artifact.scenes.slice(0, 3).map((sc, si) => (
                  <span
                    key={sc.id || si}
                    className="inline-flex max-w-[130px] items-center gap-1 truncate rounded border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))] px-1.5 py-0.5 text-[0.6875rem] text-soft"
                  >
                    <span className="font-mono text-[0.625rem] text-[hsl(var(--accent))]">{si + 1}</span>
                    <span className="truncate">{sc.title}</span>
                  </span>
                ))}
                {message.artifact.scenes.length > 3 && (
                  <span className="rounded px-1.5 py-0.5 font-mono text-[0.6875rem] text-muted-ink">
                    +{message.artifact.scenes.length - 3}
                  </span>
                )}
              </div>
            )}

            {message.artifact.type === 'presentation' && Array.isArray(message.artifact.slides) && message.artifact.slides.length > 0 && (
              <div className="flex flex-wrap gap-1 border-t border-[hsl(var(--ink))]/[0.07] pt-2">
                {message.artifact.slides.slice(0, 3).map((sl, si) => (
                  <span
                    key={sl.id || si}
                    className="inline-flex max-w-[130px] items-center gap-1 truncate rounded border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))] px-1.5 py-0.5 text-[0.6875rem] text-soft"
                  >
                    <span className="font-mono text-[0.625rem] text-[hsl(var(--accent))]">{si + 1}</span>
                    <span className="truncate">{sl.title}</span>
                  </span>
                ))}
              </div>
            )}
          </button>
        )}

        {isLast && !showTyping && !typingFor && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
            className="mt-3 space-y-2"
          >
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
          </motion.div>
        )}

        <div
          className={cn(
            'mt-2 flex flex-wrap items-center gap-2 transition-opacity duration-150',
            showTyping
              ? 'opacity-0'
              : message.offlineFallback || message.partialResumable || message.artifact?.incomplete
                ? 'opacity-100'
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

          {(message.offlineFallback || message.partialResumable || message.artifact?.incomplete) &&
            onRetryTurn && (
              <button
                type="button"
                onClick={onRetryTurn}
                className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--surface-2))] px-2.5 text-[0.72rem] font-medium text-soft transition-colors duration-150 hover:border-[hsl(var(--accent))]/45 hover:text-ink"
                title={
                  message.artifact?.incomplete
                    ? 'Resume generating remaining parts from saved checkpoint without rewriting from scratch'
                    : 'Reconnected? Upgrade this answer with full live AI'
                }
              >
                <WifiOff className="h-3 w-3 text-[hsl(var(--lamp))]" strokeWidth={1.7} />
                <span>
                  {message.artifact?.incomplete || message.partialResumable
                    ? 'Partial saved'
                    : 'Offline mode'}
                </span>
                <RotateCcw className="h-3 w-3 text-[hsl(var(--accent))]" strokeWidth={1.7} />
                <span>
                  {message.artifact?.incomplete || message.partialResumable
                    ? 'Continue generating'
                    : 'Retry live AI'}
                </span>
              </button>
            )}
        </div>
      </div>
    </motion.article>
  )
}

export default MessageBubble
