import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUp, Clapperboard, FileText, ListChecks, Loader2, Paperclip, Presentation, X } from 'lucide-react'
import { CHIP_MOTION, EASE_OUT } from '@/lib/motion.ts'
import { useAppStore } from '@/store/useAppStore.ts'
import { useChat } from '@/hooks/useChat.ts'
import {
  ACCEPTED_FILE_TYPES,
  MAX_ATTACHMENTS,
  formatFileSize,
  processUploadedFile,
} from '@/lib/files.ts'
import { cn } from '@/lib/utils'

const CANVAS_SHORTCUTS = [
  { label: 'Code video', shortLabel: 'Video', prefix: 'Make a programmatic video explaining ', icon: Clapperboard },
  { label: 'Slides', shortLabel: 'Slides', prefix: 'Make a slide presentation on ', icon: Presentation },
  { label: 'Study quiz', shortLabel: 'Quiz', prefix: 'Make an interactive quiz on ', icon: ListChecks },
]

export function Composer() {
  const draft = useAppStore((s) => s.draft)
  const setDraft = useAppStore((s) => s.setDraft)
  const canvasOpen = useAppStore((s) => s.canvasOpen)
  const pendingAttachments = useAppStore((s) => s.pendingAttachments)
  const addPendingAttachments = useAppStore((s) => s.addPendingAttachments)
  const removePendingAttachment = useAppStore((s) => s.removePendingAttachment)
  const typingFor = useAppStore((s) => s.typingFor)
  const { send } = useChat()

  const [composing, setComposing] = React.useState(false)
  const [focused, setFocused] = React.useState(false)
  const [dragging, setDragging] = React.useState(false)
  const [processing, setProcessing] = React.useState(false)
  const [uploadError, setUploadError] = React.useState('')

  const textareaRef = React.useRef(null)
  const fileInputRef = React.useRef(null)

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
    send(draft)
  }

  const applyShortcut = (prefix) => {
    setDraft(prefix)
    requestAnimationFrame(() => {
      const el = textareaRef.current
      if (!el) return
      el.focus()
      el.setSelectionRange(prefix.length, prefix.length)
    })
  }

  return (
    <div className="relative z-20 w-full shrink-0 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-6">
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
            'relative rounded-xl border bg-[hsl(var(--card))] p-2 shadow-soft transition-colors duration-150',
            dragging
              ? 'border-[hsl(var(--accent))] bg-[hsl(var(--accent))]/[0.04]'
              : focused
                ? 'border-[hsl(var(--accent))]/55'
                : 'border-[hsl(var(--ink))]/[0.1] hover:border-[hsl(var(--ink))]/[0.18]'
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
            <div className="mb-1.5 flex flex-wrap gap-2 px-1.5 pt-1">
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
            <p className="px-2.5 pb-1.5 text-[0.75rem] text-[hsl(var(--danger))]">{uploadError}</p>
          )}

          <div className="flex items-end gap-1.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={processing || pendingAttachments.length >= MAX_ATTACHMENTS}
              aria-label="Upload file or screenshot"
              title="Attach screenshot, PDF, notes, or code"
              className="mb-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink/75 transition-colors duration-150 hover:bg-[hsl(var(--ink))]/[0.08] hover:text-ink disabled:opacity-45"
            >
              <Paperclip className="h-4 w-4" strokeWidth={1.65} />
            </button>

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
                dragging
                  ? 'Drop screenshot, PDF, or notes here...'
                  : 'Message Ocita, or drop notes...'
              }
              aria-label="Message Ocita"
              className="overlay-scroll max-h-[180px] min-h-[2.5rem] flex-1 resize-none bg-transparent px-1.5 py-2 text-[0.9375rem] leading-relaxed text-ink outline-none placeholder:text-muted-ink"
            />
            <button
              type="button"
              onClick={submit}
              disabled={!canSend}
              aria-label={busy ? 'Ocita is replying, ready to send once finished' : 'Send message'}
              title={busy ? 'Ocita is replying, finish typing and send once ready' : 'Send message'}
              className={cn(
                'press-scale mb-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors duration-150',
                canSend
                  ? 'bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))] shadow-inset'
                  : 'bg-[hsl(var(--ink))]/[0.12] text-soft'
              )}
            >
              <ArrowUp className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-1.5 px-1.5 pb-0.5 pt-1.5">
            <AnimatePresence mode="wait" initial={false}>
              {!busy && draft.length === 0 ? (
                <motion.div
                  key="composer-shortcuts"
                  initial={{ opacity: 0, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.15, ease: EASE_OUT }}
                  className="flex flex-wrap items-center gap-1.5"
                >
                  {CANVAS_SHORTCUTS.map((sc) => {
                    const Icon = sc.icon
                    return (
                      <button
                        key={sc.label}
                        type="button"
                        onClick={() => applyShortcut(sc.prefix)}
                        className="press-scale inline-flex h-6 items-center gap-1 rounded-md border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--surface-2))] px-2 text-[0.72rem] font-medium text-soft transition-colors hover:border-[hsl(var(--ink))]/25 hover:text-ink"
                      >
                        <Icon className="h-3 w-3 text-[hsl(var(--accent))]" strokeWidth={1.7} />
                        <span>{canvasOpen ? sc.shortLabel : sc.label}</span>
                      </button>
                    )
                  })}
                </motion.div>
              ) : (
                <motion.p
                  key={busy ? 'composer-busy' : 'composer-hints'}
                  initial={{ opacity: 0, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.15, ease: EASE_OUT }}
                  className="hidden text-[0.75rem] text-muted-ink sm:block"
                >
                  {busy ? (
                    <span>Ocita is replying, keep typing your next thought</span>
                  ) : (
                    <>
                      <span className="kbd mr-1">Enter</span> send
                      <span className="mx-1.5">·</span>
                      <span className="kbd mr-1">Shift</span> + <span className="kbd mx-1">Enter</span> new
                      line
                      <span className="mx-1.5">·</span>
                      <span>Attach PDF, notes, or image</span>
                    </>
                  )}
                </motion.p>
              )}
            </AnimatePresence>
            {draft.length > 1200 && (
              <span className="ml-auto font-mono text-[0.75rem] tabular-nums text-muted-ink">
                {draft.length}/4000
              </span>
            )}
          </div>
        </div>
        <p className="mx-auto mt-2 max-w-[34ch] px-4 text-center text-[0.72rem] leading-relaxed text-muted-ink sm:max-w-md">
          AI companion, not a therapist. In a crisis, reach a helpline or someone you trust.
        </p>
      </div>
    </div>
  )
}

export default Composer
