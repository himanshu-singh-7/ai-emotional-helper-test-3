import React from 'react'
import { motion } from 'framer-motion'
import { Trash2, X } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore.ts'
import { OCITA_PLUGINS } from '../../shared/plugins.js'
import { Modal } from '@/components/Modal.jsx'
import { SPRING_SNAPPY } from '@/lib/motion.ts'
import { cn } from '@/lib/utils'

function Segmented({ options, value, onChange, label }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex gap-1 rounded-lg border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))] p-1"
    >
      {options.map((option) => {
        const active = value === option.value
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            className={cn(
              'relative h-7 flex-1 rounded-sm px-2.5 text-[0.75rem] font-medium transition-colors duration-150',
              active ? 'text-ink' : 'text-soft hover:text-ink'
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${label}`}
                transition={SPRING_SNAPPY}
                className="absolute inset-0 rounded-sm bg-[hsl(var(--card))] shadow-soft"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10">{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-6 w-11 shrink-0 rounded-full border transition-colors duration-150',
        checked
          ? 'border-[hsl(var(--accent))]/50 bg-[hsl(var(--accent))]'
          : 'border-[hsl(var(--ink))]/[0.14] bg-[hsl(var(--surface-2))]'
      )}
    >
      <span
        className={cn(
          'block h-4 w-4 rounded-full bg-white shadow-soft transition-transform duration-150',
          checked ? 'translate-x-[22px]' : 'translate-x-[3px]'
        )}
      />
    </button>
  )
}

function Row({ title, hint, children }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <p className="text-[0.875rem] font-medium text-ink">{title}</p>
        {hint && <p className="mt-0.5 text-[0.75rem] leading-snug text-soft">{hint}</p>}
      </div>
      {children}
    </div>
  )
}

export function SettingsDialog() {
  const open = useAppStore((s) => s.settingsOpen)
  const setOpen = useAppStore((s) => s.setSettingsOpen)
  const prefs = useAppStore((s) => s.prefs)
  const setPreferences = useAppStore((s) => s.setPreferences)
  const memories = useAppStore((s) => s.memories)
  const deleteMemory = useAppStore((s) => s.deleteMemory)
  const clearMemories = useAppStore((s) => s.clearMemories)
  const clearHistory = useAppStore((s) => s.clearHistory)
  const [confirming, setConfirming] = React.useState(false)

  React.useEffect(() => {
    if (!open) setConfirming(false)
  }, [open])

  return (
    <Modal
      open={open}
      onOpenChange={setOpen}
      title="Preferences"
      description="Adjust reading comfort, pacing, and saved memory."
      className="max-w-xl"
    >
      <div className="divide-y divide-[hsl(var(--ink))]/[0.08]">
        <Row title="Theme" hint="Switch between Morning (white) and Night (black).">
          <div className="w-[10rem]">
            <Segmented
              label="Theme"
              value={prefs.theme}
              onChange={(theme) => setPreferences({ theme })}
              options={[
                { value: 'paper', label: 'Morning' },
                { value: 'night', label: 'Night' },
              ]}
            />
          </div>
        </Row>

        <Row title="Text size" hint="Applies to conversation messages.">
          <div className="w-[10rem]">
            <Segmented
              label="Text size"
              value={prefs.textSize}
              onChange={(textSize) => setPreferences({ textSize })}
              options={[
                { value: 'sm', label: 'S' },
                { value: 'md', label: 'M' },
                { value: 'lg', label: 'L' },
              ]}
            />
          </div>
        </Row>

        <div className="py-3.5">
          <p className="text-[0.875rem] font-medium text-ink">Pace</p>
          <p className="mt-0.5 text-[0.75rem] text-soft">
            How much space Ocita leaves between thoughts
          </p>
          <div className="mt-2.5">
            <Segmented
              label="Pace"
              value={prefs.pacing}
              onChange={(pacing) => setPreferences({ pacing })}
              options={[
                { value: 'slow', label: 'Slow' },
                { value: 'normal', label: 'Steady' },
                { value: 'fast', label: 'Quick' },
              ]}
            />
          </div>
        </div>

        <div className="py-3.5">
          <p className="text-[0.875rem] font-medium text-ink">Reply length</p>
          <p className="mt-0.5 text-[0.75rem] text-soft">
            Choose shorter replies when you want less to read
          </p>
          <div className="mt-2.5">
            <Segmented
              label="Reply length"
              value={prefs.messageLength}
              onChange={(messageLength) => setPreferences({ messageLength })}
              options={[
                { value: 'concise', label: 'Brief' },
                { value: 'balanced', label: 'Balanced' },
                { value: 'detailed', label: 'Full' },
              ]}
            />
          </div>
        </div>

        <Row title="Reduce motion" hint="Disables entrance motion and breathing expansion.">
          <Toggle
            label="Reduce motion"
            checked={prefs.reduceMotion}
            onChange={(reduceMotion) => setPreferences({ reduceMotion })}
          />
        </Row>
      </div>

      <div className="mt-5 rounded-lg border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))] p-3.5">
        <p className="text-[0.8125rem] font-medium text-ink">Plugins &amp; tool harness</p>
        <p className="mt-0.5 text-[0.75rem] leading-relaxed text-soft">
          Control how Ocita balances tokens, inline OpenUI cards, Canvas tools, and browser hooks.
        </p>
        <div className="mt-2.5 divide-y divide-[hsl(var(--ink))]/[0.07]">
          {OCITA_PLUGINS.map((plugin) => {
            const enabled = Boolean(prefs.plugins?.[plugin.id])
            return (
              <div key={plugin.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-[0.8125rem] font-medium text-ink">{plugin.name}</p>
                    <span className="rounded bg-[hsl(var(--ink))]/[0.06] px-1.5 py-0.5 text-[0.6875rem] text-muted-ink">
                      {plugin.origin}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[0.72rem] leading-snug text-soft">{plugin.summary}</p>
                </div>
                <Toggle
                  label={plugin.name}
                  checked={enabled}
                  onChange={(nextVal) =>
                    setPreferences({
                      plugins: {
                        ...prefs.plugins,
                        [plugin.id]: nextVal,
                      },
                    })
                  }
                />
              </div>
            )
          })}
        </div>
      </div>

      <div className="mt-5 rounded-lg border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[0.8125rem] font-medium text-ink">Saved memory across chats</p>
          {memories.length > 0 && (
            <button
              type="button"
              onClick={clearMemories}
              className="text-[0.75rem] text-soft underline-offset-2 hover:text-ink hover:underline"
            >
              Forget all
            </button>
          )}
        </div>
        {memories.length === 0 ? (
          <p className="mt-1 text-[0.75rem] leading-relaxed text-soft">
            Nothing saved yet. Details you share like your name or classes appear here so you can
            review or remove them anytime.
          </p>
        ) : (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {memories.map((mem) => (
              <span
                key={mem.id}
                className="inline-flex items-center gap-1.5 rounded-md border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] px-2.5 py-1 text-[0.75rem] text-ink"
              >
                <span className="text-muted-ink">{mem.key.replace(/_/g, ' ')}:</span>
                <span>{mem.value}</span>
                <button
                  type="button"
                  onClick={() => deleteMemory(mem.id)}
                  aria-label={`Forget ${mem.key}`}
                  className="text-muted-ink transition-colors duration-150 hover:text-[hsl(var(--danger))]"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-3 rounded-lg border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))] p-3.5">
        <p className="text-[0.8125rem] font-medium text-ink">Chat history & privacy</p>
        <p className="mt-1 text-[0.75rem] leading-relaxed text-soft">
          Chats are stored locally and synced if you sign in. Clearing deletes all saved threads.
        </p>
        {confirming ? (
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                clearHistory()
                setConfirming(false)
                setOpen(false)
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[hsl(var(--danger))] px-3 text-[0.75rem] font-medium text-white"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Delete everything</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="h-8 rounded-md px-3 text-[0.75rem] text-soft hover:text-ink"
            >
              Keep
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-md border border-[hsl(var(--danger))]/30 px-3 text-[0.75rem] font-medium text-[hsl(var(--danger))] transition-colors duration-150 hover:bg-[hsl(var(--danger))]/10"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Clear all chats</span>
          </button>
        )}
      </div>

      <p className="mt-4 text-[0.75rem] leading-relaxed text-muted-ink">
        Ocita is an AI companion, not a therapist or crisis service. In danger, call local emergency
        services or browse{' '}
        <a
          href="https://findahelpline.com"
          target="_blank"
          rel="noreferrer"
          className="underline decoration-[hsl(var(--accent))]/40 underline-offset-2 hover:text-ink"
        >
          findahelpline.com
        </a>
        .
      </p>
    </Modal>
  )
}

export default SettingsDialog
