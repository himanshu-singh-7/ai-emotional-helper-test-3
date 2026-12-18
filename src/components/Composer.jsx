import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowUp,
  Clapperboard,
  FileText,
  Gauge,
  ListChecks,
  Loader2,
  MessageCircle,
  Paperclip,
  Presentation,
  X,
} from 'lucide-react'
import { CHIP_MOTION } from '@/lib/motion.ts'
import { useAppStore } from '@/store/useAppStore.ts'
import { useChat } from '@/hooks/useChat.ts'
import {
  ACCEPTED_FILE_TYPES,
  MAX_ATTACHMENTS,
  formatFileSize,
  processUploadedFile,
} from '@/lib/files.ts'
import { cn } from '@/lib/utils'

const TASK_MODES = [
  {
    id: 'talk',
    label: 'Talk',
    shortLabel: 'Talk',
    icon: MessageCircle,
    placeholder: 'Write what is on your mind, or drop notes...',
    prefix: '',
  },
  {
    id: 'video',
    label: 'Video Studio',
    shortLabel: 'Video',
    icon: Clapperboard,
    placeholder: 'Describe a concept to animate in Video Studio...',
    prefix: 'Make a programmatic explainer video explaining ',
    matchRe: /\b(video|animate|animation|visuali[sz]e)\b/i,
  },
  {
    id: 'slides',
    label: 'Smart Slides',
    shortLabel: 'Slides',
    icon: Presentation,
    placeholder: 'Topic or notes for a structured slide deck...',
    prefix: 'Make a slide presentation on ',
    matchRe: /\b(slide|slides|presentation|deck|ppt)\b/i,
  },
  {
    id: 'quiz',
    label: 'Study Quiz',
    shortLabel: 'Quiz',
    icon: ListChecks,
    placeholder: 'Topic or notes to test yourself on...',
    prefix: 'Make an interactive quiz on ',
    matchRe: /\b(quiz|mcq|test me|flashcard)\b/i,
  },
]

const PACING_CYCLE = [
  { id: 'slow', label: 'Slow pace' },
  { id: 'normal', label: 'Steady' },
  { id: 'fast', label: 'Quick' },
]

export function Composer() {
  const draft = useAppStore((s) => s.draft)
  const setDraft = useAppStore((s) => s.setDraft)
  const canvasOpen = useAppStore((s) => s.canvasOpen)
  const pacing = useAppStore((s) => s.prefs.pacing)
  const setPreferences = useAppStore((s) => s.setPreferences)
  const pendingAttachments = useAppStore((s) => s.pendingAttachments)
  const addPendingAttachments = useAppStore((s) => s.addPendingAttachments)
  const removePendingAttachment = useAppStore((s) => s.removePendingAttachment)
  const typingFor = useAppStore((s) => s.typingFor)
  const { send } = useChat()

  const [mode, setMode] = React.useState('talk')
  const [composing, setComposing] = React.useState(false)
  const [focused, setFocused] = React.useState(false)
  const [dragging, setDragging] = React.useState(false)
  const [processing, setProcessing] = React.useState(false)
  const [uploadError, setUploadError] = React.useState('')

  const textareaRef = React.useRef(null)
  const fileInputRef = React.useRef(null)

  const activeMode = TASK_MODES.find((m) => m.id === mode) || TASK_MODES[0]
  const activePace = PACING_CYCLE.find((p) => p.id === pacing) || PACING_CYCLE[1]
  const busy = Boolean(typingFor)
  const canSend = (draft.trim().length > 0 || pendingAttachments.length > 0) && !busy && !processing

  React.useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = '0px'
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`
  }, [draft])

  React.useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape' && focused) textareaRef.current?.blur()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [focused])

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || [])
    if (!files.length) return
    setUploadError('')

    const remaining = MAX_ATTACHMENTS - pendingAttachments.length
    if (remaining <= 0) {
      setUploadError(`You can attach up to ${MAX_ATTACHMENTS} files per message.`)
      return
    }

    setProcessing(true)
    try {
      const processed = []
      for (const file of files.slice(0, remaining)) {
        const item = await processUploadedFile(file)
        processed.push(item)
      }
      if (processed.length) {
        addPendingAttachments(processed)
      }
      if (files.length > remaining) {
        setUploadError(`Only the first ${remaining} file(s) were added (max ${MAX_ATTACHMENTS}).`)
      }
    } catch (err) {
      setUploadError(err?.message || 'Could not read that file.')
    } finally {
      setProcessing(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handlePaste = (e) => {
    const items = Array.from(e.clipboardData?.items || [])
    const imageFiles = items
      .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
      .map((item) => item.getAsFile())
      .filter(Boolean)
    if (imageFiles.length > 0) {
      e.preventDefault()
      handleFiles(imageFiles)
    }
  }

  const submit = () => {
    if (!canSend) return
    setUploadError('')
    let finalText = draft.trim()
    if (activeMode.id !== 'talk' && activeMode.prefix) {
      if (!finalText && pendingAttachments.length > 0) {
        finalText = `${activeMode.prefix}my attached notes`
      } else if (finalText && activeMode.matchRe && !activeMode.matchRe.test(finalText)) {
        finalText = `${activeMode.prefix}${finalText}`
      }
    }
    send(finalText)
    setMode('talk')
  }

  const cyclePace = () => {
    const idx = PACING_CYCLE.findIndex((p) => p.id === pacing)
    const next = PACING_CYCLE[(idx + 1) % PACING_CYCLE.length]
    setPreferences({ pacing: next.id })
  }

  return (
    <div className="relative z-20 w-full shrink-0 px-4 pb-[max(0.875rem,env(safe-area-inset-bottom))] md:px-6">
      <div className="mx-auto max-w-chat">
        <div
          onDragOver={(e) => {
            e.preventDefault()
            if (!busy) setDragging(true)
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false)
          }}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            if (!busy && e.dataTransfer?.files?.length) {
              handleFiles(e.dataTransfer.files)
            }
          }}
          className={cn(
            'relative rounded-2xl border bg-[hsl(var(--card))] p-2.5 shadow-soft transition-colors duration-150',
            dragging
              ? 'border-[hsl(var(--accent))] bg-[hsl(var(--accent))]/[0.04]'
              : focused
                ? 'border-[hsl(var(--accent))]/55'
                : 'border-[hsl(var(--ink))]/[0.11] hover:border-[hsl(var(--ink))]/[0.2]'
          )}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={ACCEPTED_FILE_TYPES}
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />

          {(pendingAttachments.length > 0 || processing) && (
            <div className="mb-2 flex flex-wrap gap-2 px-1 pt-0.5">
              <AnimatePresence initial={false}>
                {pendingAttachments.map((att) => (
                  <motion.div
                    key={att.id}
                    layout="position"
                    {...CHIP_MOTION}
                    className="group/chip flex max-w-[230px] items-center gap-2 rounded-lg border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--surface-2))] p-1.5 pr-2"
                  >
                    {att.kind === 'image' && att.dataUrl ? (
                      <img
                        src={att.dataUrl}
                        alt={att.name}
                        className="h-8 w-8 shrink-0 rounded-md object-cover ring-1 ring-[hsl(var(--ink))]/10"
                      />
                    ) : (
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[hsl(var(--accent))]/12 text-[hsl(var(--accent))]">
                        <FileText className="h-4 w-4" strokeWidth={1.6} />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.75rem] font-medium text-ink">{att.name}</p>
                      <p className="font-mono text-[0.6875rem] text-muted-ink">
                        {att.pageCount ? `${att.pageCount}p · ` : ''}
                        {formatFileSize(att.size)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removePendingAttachment(att.id)}
                      aria-label={`Remove ${att.name}`}
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-muted-ink transition-colors hover:bg-[hsl(var(--ink))]/10 hover:text-ink"
                    >
                      <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
              {processing && (
                <div className="flex items-center gap-2 rounded-lg border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))] px-2.5 py-1.5 text-[0.75rem] text-soft">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[hsl(var(--accent))]" />
                  <span>Reading file…</span>
                </div>
              )}
            </div>
          )}

          {uploadError && (
            <p className="px-2 pb-1.5 text-[0.75rem] text-[hsl(var(--danger))]">{uploadError}</p>
          )}

          {/* Active Task Mode Banner (Manus / Kimi style) */}
          {mode !== 'talk' && (
            <div className="mb-1 flex items-center justify-between px-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[hsl(var(--accent))]/12 px-2 py-0.5 text-[0.72rem] font-medium text-[hsl(var(--accent))]">
                <activeMode.icon className="h-3 w-3" />
                <span>{activeMode.label}</span>
              </span>
              <button
                type="button"
                onClick={() => setMode('talk')}
                className="text-[0.7rem] text-muted-ink hover:text-ink"
              >
                Switch to chat
              </button>
            </div>
          )}

          <div className="flex items-end gap-1.5">
            <label htmlFor="ocita-composer" className="sr-only">
              Message Ocita
            </label>
            <textarea
              id="ocita-composer"
              ref={textareaRef}
              value={draft}
              rows={1}
              maxLength={4000}
              onChange={(e) => setDraft(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onPaste={handlePaste}
              onCompositionStart={() => setComposing(true)}
              onCompositionEnd={() => setComposing(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !composing) {
                  e.preventDefault()
                  if (canSend) submit()
                }
              }}
              placeholder={
                dragging ? 'Drop screenshot, PDF, or notes here...' : activeMode.placeholder
              }
              aria-label="Message Ocita"
              className="overlay-scroll max-h-[180px] min-h-[2.6rem] flex-1 resize-none bg-transparent px-2 py-2 text-[0.9375rem] leading-relaxed text-ink outline-none placeholder:text-muted-ink"
            />
          </div>

          {/* Kimi / GLM Task Dispatcher Bottom Bar */}
          <div className="mt-1 flex items-center justify-between gap-1.5 border-t border-[hsl(var(--ink))]/[0.07] px-0.5 pt-2 sm:px-1">
            <div className="flex min-w-0 flex-1 items-center gap-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={processing || pendingAttachments.length >= MAX_ATTACHMENTS}
                aria-label="Upload file or screenshot"
                title="Attach screenshot, PDF, notes, or code"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--surface-2))] text-ink/75 transition-colors duration-150 hover:border-[hsl(var(--ink))]/22 hover:text-ink disabled:opacity-45"
              >
                <Paperclip className="h-3.5 w-3.5" strokeWidth={1.7} />
              </button>

              <div
                role="group"
                aria-label="Studio task mode"
                className="flex min-w-0 items-center gap-1"
              >
                {TASK_MODES.map((m) => {
                  const Icon = m.icon
                  const isActive = mode === m.id
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setMode(m.id)
                        textareaRef.current?.focus()
                      }}
                      className={cn(
                        'press-scale inline-flex h-7 shrink-0 items-center gap-1 rounded-md border px-1.5 text-[0.6875rem] font-medium transition-colors sm:px-2 sm:text-[0.72rem]',
                        isActive
                          ? 'border-[hsl(var(--accent))]/45 bg-[hsl(var(--accent))]/14 text-ink'
                          : 'border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))]/75 text-soft hover:border-[hsl(var(--ink))]/20 hover:text-ink'
                      )}
                    >
                      <Icon
                        className={cn('h-3 w-3 shrink-0', isActive ? 'text-[hsl(var(--accent))]' : 'text-muted-ink')}
                        strokeWidth={1.7}
                      />
                      <span className="sm:hidden">{m.shortLabel}</span>
                      <span className="hidden sm:inline">{canvasOpen ? m.shortLabel : m.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {draft.length > 1200 && (
                <span className="font-mono text-[0.7rem] tabular-nums text-muted-ink">
                  {draft.length}/4000
                </span>
              )}

              <button
                type="button"
                onClick={cyclePace}
                title="Adjust reply pacing"
                className="hidden h-7 items-center gap-1 rounded-md border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))]/75 px-2 text-[0.72rem] text-soft transition-colors hover:text-ink sm:inline-flex"
              >
                <Gauge className="h-3 w-3 text-muted-ink" strokeWidth={1.6} />
                <span>{activePace.label}</span>
              </button>

              <button
                type="button"
                onClick={submit}
                disabled={!canSend}
                aria-label={busy ? 'Ocita is replying, ready to send once finished' : 'Send message'}
                title={busy ? 'Ocita is replying, finish typing and send once ready' : 'Send message'}
                className={cn(
                  'press-scale flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors duration-150',
                  canSend
                    ? 'bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))] shadow-inset'
                    : 'bg-[hsl(var(--ink))]/[0.1] text-muted-ink'
                )}
              >
                <ArrowUp className="h-4 w-4" strokeWidth={1.85} />
              </button>
            </div>
          </div>
        </div>
        <p className="mx-auto mt-1.5 max-w-[36ch] px-4 text-center text-[0.7rem] leading-relaxed text-muted-ink sm:max-w-md">
          AI companion, not a therapist. In a crisis, reach a helpline or someone you trust.
        </p>
      </div>
    </div>
  )
}

export default Composer
