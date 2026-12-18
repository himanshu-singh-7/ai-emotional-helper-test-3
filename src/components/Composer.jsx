import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowUp,
  Clapperboard,
  FileText,
  Gauge,
  Globe,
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
    label: 'Chat',
    shortLabel: 'Chat',
    icon: MessageCircle,
    placeholder: 'Write what is on your mind, paste a URL, or drop notes...',
    prefix: '',
  },
  {
    id: 'video',
    label: 'Video',
    shortLabel: 'Video',
    icon: Clapperboard,
    placeholder: 'Describe a concept to animate in Video Studio...',
    prefix: 'Make a programmatic explainer video explaining ',
    matchRe: /\b(video|animate|animation|visuali[sz]e)\b/i,
  },
  {
    id: 'slides',
    label: 'Slides',
    shortLabel: 'Slides',
    icon: Presentation,
    placeholder: 'Topic or notes for a structured slide deck...',
    prefix: 'Make a slide presentation on ',
    matchRe: /\b(slide|slides|presentation|deck|ppt)\b/i,
  },
  {
    id: 'quiz',
    label: 'Quiz',
    shortLabel: 'Quiz',
    icon: ListChecks,
    placeholder: 'Topic or notes to test yourself on...',
    prefix: 'Make an interactive quiz on ',
    matchRe: /\b(quiz|mcq|test me|flashcard)\b/i,
  },
  {
    id: 'browser',
    label: 'Browser',
    shortLabel: 'Browser',
    icon: Globe,
    placeholder: 'Enter a website URL or domain (e.g. ferasetu.com) to browse live...',
    prefix: 'use browser to open ',
    matchRe: /\b(use\s+browser|open\s+browser|browse|visit)\b/i,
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

  // Auto-grow between 1 row (~40px) and ~6 rows (160px), then scroll internally
  React.useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = '0px'
    el.style.height = `${Math.max(40, Math.min(el.scrollHeight, 160))}px`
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
      if (processed.length) addPendingAttachments(processed)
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
    <div className="relative z-20 w-full shrink-0 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto w-full max-w-chat">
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
            'relative rounded-md border bg-[hsl(var(--surface))] p-3 shadow-soft transition-all duration-150',
            dragging
              ? 'border-[hsl(var(--accent))] bg-[hsl(var(--accent))]/[0.05] ring-2 ring-[hsl(var(--ring))]/30'
              : focused
                ? 'border-[hsl(var(--accent))] ring-2 ring-[hsl(var(--ring))]/25'
                : 'border-[hsl(var(--border))] hover:border-[hsl(var(--ink))]/25'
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
            <div className="mb-2 flex flex-wrap gap-2">
              <AnimatePresence initial={false}>
                {pendingAttachments.map((att) => (
                  <motion.div
                    key={att.id}
                    layout="position"
                    {...CHIP_MOTION}
                    className="flex max-w-[230px] items-center gap-2 rounded-sm border border-[hsl(var(--border))] bg-[hsl(var(--surface-2))] p-1.5 pr-2"
                  >
                    {att.kind === 'image' && att.dataUrl ? (
                      <img
                        src={att.dataUrl}
                        alt={att.name}
                        className="h-8 w-8 shrink-0 rounded-sm object-cover ring-1 ring-[hsl(var(--ink))]/10"
                      />
                    ) : (
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-[hsl(var(--accent))]/14 text-[hsl(var(--accent))]">
                        <FileText className="h-4 w-4" strokeWidth={1.6} />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.8125rem] font-medium text-ink">{att.name}</p>
                      <p className="font-mono text-[0.75rem] text-muted-ink">
                        {att.pageCount ? `${att.pageCount}p · ` : ''}
                        {formatFileSize(att.size)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removePendingAttachment(att.id)}
                      aria-label={`Remove ${att.name}`}
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-muted-ink transition-colors duration-150 hover:bg-[hsl(var(--ink))]/10 hover:text-ink"
                    >
                      <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
              {processing && (
                <div className="flex items-center gap-2 rounded-sm border border-[hsl(var(--border))] bg-[hsl(var(--surface-2))] px-2.5 py-1.5 text-[0.8125rem] text-soft">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[hsl(var(--accent))]" />
                  <span>Reading file…</span>
                </div>
              )}
            </div>
          )}

          {uploadError && (
            <p className="pb-2 text-[0.8125rem] text-[hsl(var(--danger))]">{uploadError}</p>
          )}

          {mode !== 'talk' && (
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-sm bg-[hsl(var(--accent))]/14 px-2 py-0.5 text-[0.8125rem] font-medium text-[hsl(var(--accent))]">
                <activeMode.icon className="h-3.5 w-3.5" />
                <span>{activeMode.label} mode</span>
              </span>
              <button
                type="button"
                onClick={() => setMode('talk')}
                className="text-[0.8125rem] text-muted-ink transition-colors duration-150 hover:text-ink"
              >
                Reset
              </button>
            </div>
          )}

          {/* Auto-growing textarea + bottom action toolbar */}
          <div className="flex items-end gap-2">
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
              className="composer-textarea overlay-scroll max-h-[160px] min-h-[40px] flex-1 resize-none py-1.5 text-[1rem] leading-[1.5] text-ink placeholder:text-muted-ink"
            />
          </div>

          <div className="mt-2 flex items-center justify-between gap-2 border-t border-[hsl(var(--border))] pt-2">
            <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto pb-0.5 sm:pb-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={processing || pendingAttachments.length >= MAX_ATTACHMENTS}
                aria-label="Attach file or image"
                title="Attach screenshot, PDF, notes, or code"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-[hsl(var(--border))] bg-[hsl(var(--surface-2))] text-soft transition-colors duration-150 hover:border-[hsl(var(--ink))]/25 hover:text-ink disabled:opacity-45"
              >
                <Paperclip className="h-4 w-4" strokeWidth={1.65} />
              </button>

              <div role="group" aria-label="Workspace mode" className="flex shrink-0 items-center gap-1">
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
                        'press-scale inline-flex h-8 shrink-0 items-center gap-1.5 rounded-sm border px-2 text-[0.8125rem] font-medium transition-all duration-150',
                        isActive
                          ? 'border-[hsl(var(--accent))]/50 bg-[hsl(var(--accent))]/[0.12] text-ink'
                          : 'border-transparent bg-transparent text-soft hover:border-[hsl(var(--border))] hover:bg-[hsl(var(--surface-2))] hover:text-ink'
                      )}
                    >
                      <Icon
                        className={cn('h-3.5 w-3.5 shrink-0', isActive ? 'text-[hsl(var(--accent))]' : 'text-muted-ink')}
                        strokeWidth={1.7}
                      />
                      <span>{m.shortLabel}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {draft.length > 1200 && (
                <span className="font-mono text-[0.8125rem] tabular-nums text-muted-ink">
                  {draft.length}/4000
                </span>
              )}

              <button
                type="button"
                onClick={cyclePace}
                title="Adjust reply pacing"
                aria-label={`Reply pacing: ${activePace.label}`}
                className="hidden h-8 items-center gap-1.5 rounded-sm border border-[hsl(var(--border))] bg-[hsl(var(--surface-2))] px-2.5 text-[0.8125rem] text-soft transition-colors duration-150 hover:text-ink sm:inline-flex"
              >
                <Gauge className="h-3.5 w-3.5 text-muted-ink" strokeWidth={1.6} />
                <span>{activePace.label}</span>
              </button>

              <button
                type="button"
                onClick={submit}
                disabled={!canSend}
                aria-label={busy ? 'Sending disabled while Ocita is replying' : 'Send message'}
                title={busy ? 'Ocita is replying…' : 'Send message (Enter)'}
                className={cn(
                  'press-scale flex h-8 w-8 shrink-0 items-center justify-center rounded-sm transition-all duration-150',
                  canSend
                    ? 'bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))] shadow-inset hover:opacity-90'
                    : 'cursor-not-allowed bg-[hsl(var(--ink))]/[0.08] text-muted-ink opacity-60'
                )}
              >
                <ArrowUp className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
          </div>
        </div>
        <p className="mx-auto mt-2 max-w-[40ch] px-4 text-center text-[0.75rem] leading-snug text-muted-ink sm:max-w-md">
          AI companion, not a therapist. In a crisis, reach a helpline or someone you trust.
        </p>
      </div>
    </div>
  )
}

export default Composer
