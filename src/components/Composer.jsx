import React from 'react'
import { ArrowUp, Wind } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore.ts'
import { useChat } from '@/hooks/useChat.ts'
import { cn } from '@/lib/utils'

export function Composer() {
  const draft = useAppStore((s) => s.draft)
  const setDraft = useAppStore((s) => s.setDraft)
  const typingFor = useAppStore((s) => s.typingFor)
  const setBreathing = useAppStore((s) => s.setBreathing)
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
    el.style.height = `${Math.min(el.scrollHeight, 190)}px`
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
    <div className="relative z-20 w-full shrink-0 px-3 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-6">
      <div className="mx-auto max-w-chat">
        <div
          className={cn(
            'rounded-[1.55rem] border bg-[hsl(var(--card))]/80 p-2 shadow-soft backdrop-blur-xl transition-all duration-300',
            focused
              ? 'border-[hsl(var(--accent))]/45 shadow-lift'
              : 'border-[hsl(var(--ink))]/10 hover:border-[hsl(var(--ink))]/[0.16]'
          )}
        >
          <div className="flex items-end gap-2">
            <label htmlFor="kai-composer" className="sr-only">
              Message Kai
            </label>
            <textarea
              id="kai-composer"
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
              placeholder={busy ? 'Kai is still reading…' : 'What’s going on inside?'}
              aria-label="Message Kai"
              className="overlay-scroll max-h-[190px] min-h-[2.55rem] flex-1 resize-none bg-transparent px-3 py-2 text-[0.95rem] leading-relaxed text-ink outline-none placeholder:text-soft/75 disabled:opacity-60"
              disabled={busy}
            />
            <button
              type="button"
              onClick={submit}
              disabled={!canSend}
              aria-label="Send message"
              className={cn(
                'spring-hover mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all duration-300',
                canSend
                  ? 'bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))] shadow-soft'
                  : 'bg-[hsl(var(--ink))]/[0.08] text-soft'
              )}
            >
              <ArrowUp className="h-4 w-4" strokeWidth={2.2} />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 px-1.5 pb-0.5 pt-0.5">
            <button
              type="button"
              onClick={() => setBreathing(true)}
              className="inline-flex items-center gap-1.5 rounded-full px-1.5 py-1 text-[0.7rem] text-soft transition-colors hover:text-ink"
            >
              <Wind className="h-3.5 w-3.5" />
              Breathe first
            </button>
            <p className="hidden text-[0.68rem] text-soft/80 sm:block">
              <span className="kbd mr-1">Enter</span> to send
              <span className="mx-1.5">·</span>
              <span className="kbd mr-1">Shift</span> + <span className="kbd mx-1">Enter</span> for a
              new line
            </p>
            {draft.length > 1200 && (
              <span className="font-mono text-[0.65rem] text-soft">
                {draft.length}/4000
              </span>
            )}
          </div>
        </div>
        <p className="mx-auto mt-2 max-w-md text-center text-[0.66rem] leading-relaxed text-soft/70">
          Kai is an AI companion, not a therapist. In a crisis, contact a helpline or someone you trust.
        </p>
      </div>
    </div>
  )
}

export default Composer
