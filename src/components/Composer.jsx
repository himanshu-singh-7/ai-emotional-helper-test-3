import React from 'react'
import { ArrowUp } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore.ts'
import { useChat } from '@/hooks/useChat.ts'
import { cn } from '@/lib/utils'

export function Composer() {
  const draft = useAppStore((s) => s.draft)
  const setDraft = useAppStore((s) => s.setDraft)
  const typingFor = useAppStore((s) => s.typingFor)
  const { send } = useChat()
  const [composing, setComposing] = React.useState(false)
  const [focused, setFocused] = React.useState(false)
  const textareaRef = React.useRef(null)

  const busy = Boolean(typingFor)
  const canSend = draft.trim().length > 0 && !busy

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

  const submit = () => {
    if (!canSend) return
    send(draft)
  }

  return (
    <div className="relative z-20 w-full shrink-0 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-6">
      <div className="mx-auto max-w-chat">
        <div
          className={cn(
            'rounded-xl border bg-[hsl(var(--card))] p-2 shadow-soft transition-colors duration-150',
            focused
              ? 'border-[hsl(var(--accent))]/55'
              : 'border-[hsl(var(--ink))]/[0.1] hover:border-[hsl(var(--ink))]/[0.18]'
          )}
        >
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
              onCompositionStart={() => setComposing(true)}
              onCompositionEnd={() => setComposing(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !composing) {
                  e.preventDefault()
                  submit()
                }
              }}
              placeholder={busy ? 'Ocita is reading…' : 'Write what is on your mind'}
              aria-label="Message Ocita"
              className="overlay-scroll max-h-[180px] min-h-[2.5rem] flex-1 resize-none bg-transparent px-2.5 py-2 text-[0.9375rem] leading-relaxed text-ink outline-none placeholder:text-muted-ink disabled:opacity-60"
              disabled={busy}
            />
            <button
              type="button"
              onClick={submit}
              disabled={!canSend}
              aria-label="Send message"
              className={cn(
                'press-scale mb-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors duration-150',
                canSend
                  ? 'bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))] shadow-inset'
                  : 'bg-[hsl(var(--ink))]/[0.07] text-muted-ink'
              )}
            >
              <ArrowUp className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 px-2.5 pb-0.5 pt-1">
            <p className="hidden text-[0.75rem] text-muted-ink sm:block">
              <span className="kbd mr-1">Enter</span> send
              <span className="mx-1.5">·</span>
              <span className="kbd mr-1">Shift</span> + <span className="kbd mx-1">Enter</span> new
              line
            </p>
            {draft.length > 1200 && (
              <span className="ml-auto font-mono text-[0.75rem] tabular-nums text-muted-ink">
                {draft.length}/4000
              </span>
            )}
          </div>
        </div>
        <p className="mx-auto mt-2 max-w-md text-center text-[0.75rem] leading-relaxed text-muted-ink">
          AI companion, not a therapist. In a crisis, reach a helpline or someone you trust.
        </p>
      </div>
    </div>
  )
}

export default Composer
