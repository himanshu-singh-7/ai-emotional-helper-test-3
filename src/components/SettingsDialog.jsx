import React from 'react'
import { Trash2 } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore.ts'
import { Modal } from '@/components/Modal.jsx'
import { cn } from '@/lib/utils'

function Segmented({ options, value, onChange, label }) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 rounded-xl border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--ink))]/[0.03] p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
          className={cn(
            'flex-1 rounded-lg px-2 py-1.5 text-[0.76rem] font-medium transition-colors duration-200',
            value === option.value
              ? 'bg-[hsl(var(--card))] text-ink shadow-soft'
              : 'text-soft hover:text-ink'
          )}
        >
          {option.label}
        </button>
      ))}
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
        'relative h-6 w-10 shrink-0 rounded-full border transition-colors duration-300',
        checked
          ? 'border-[hsl(var(--accent))]/45 bg-[hsl(var(--accent))]/80'
          : 'border-[hsl(var(--ink))]/15 bg-[hsl(var(--ink))]/[0.08]'
      )}
    >
      <span
        className={cn(
          'absolute top-1/2 h-[18px] w-[18px] -translate-y-1/2 rounded-full bg-[hsl(var(--card))] shadow transition-all duration-300',
          checked ? 'left-[19px]' : 'left-[3px]'
        )}
      />
    </button>
  )
}

function Row({ title, hint, children }) {
  return (
    <div className="flex items-center justify-between gap-5 py-3">
      <div className="min-w-0">
        <p className="text-[0.84rem] font-medium text-ink">{title}</p>
        {hint && <p className="mt-0.5 text-[0.72rem] leading-snug text-soft">{hint}</p>}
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
  const clearHistory = useAppStore((s) => s.clearHistory)
  const [confirming, setConfirming] = React.useState(false)

  React.useEffect(() => {
    if (!open) setConfirming(false)
  }, [open])

  return (
    <Modal
      open={open}
      onOpenChange={setOpen}
      title="Make this room yours"
      description="Small changes to how Ocita talks and how this place feels."
      className="max-w-xl"
    >
      <div className="divide-y divide-[hsl(var(--ink))]/[0.08]">
        <Row title="Light" hint="Night is softer for late talks.">
          <div className="w-[9.5rem]">
            <Segmented
              label="Theme"
              value={prefs.theme}
              onChange={(theme) => setPreferences({ theme })}
              options={[
                { value: 'night', label: 'Night' },
                { value: 'paper', label: 'Daylight' },
              ]}
            />
          </div>
        </Row>

        <Row title="Reading size" hint="Ocita’s words, not the whole app.">
          <div className="w-[10.5rem]">
            <Segmented
              label="Reading size"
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

        <div className="py-3">
          <p className="text-[0.84rem] font-medium text-ink">How Ocita meets you</p>
          <p className="mt-0.5 text-[0.72rem] text-soft">
            Honest friend shares gentle reality-checks without attacking your ego.
          </p>
          <div className="mt-2.5">
            <Segmented
              label="Support mode"
              value={prefs.supportMode}
              onChange={(supportMode) => setPreferences({ supportMode })}
              options={[
                { value: 'listen', label: 'Just listen' },
                { value: 'steady', label: 'Talk it out' },
                { value: 'honest', label: 'Honest friend' },
              ]}
            />
          </div>
        </div>

        <div className="py-3">
          <p className="text-[0.84rem] font-medium text-ink">Pace</p>
          <p className="mt-0.5 text-[0.72rem] text-soft">
            How much space Ocita leaves between thoughts.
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

        <div className="py-3">
          <p className="text-[0.84rem] font-medium text-ink">Reply length</p>
          <p className="mt-0.5 text-[0.72rem] text-soft">
            A long reply can feel like a lecture. Choose what helps.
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

        <Row title="Reduce motion" hint="Stops the drifting light and the breathing circle animation.">
          <Toggle
            label="Reduce motion"
            checked={prefs.reduceMotion}
            onChange={(reduceMotion) => setPreferences({ reduceMotion })}
          />
        </Row>

        <Row title="Ask how I feel" hint="Shows the mood check-in on a new chat.">
          <Toggle
            label="Show mood check-in"
            checked={prefs.showMoodCheckin}
            onChange={(showMoodCheckin) => setPreferences({ showMoodCheckin })}
          />
        </Row>
      </div>

      <div className="mt-5 rounded-xl border border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--background))]/40 p-3.5">
        <p className="text-[0.78rem] font-medium text-ink">Your notes live here, on this device.</p>
        <p className="mt-0.5 text-[0.72rem] leading-relaxed text-soft">
          Ocita has no account and no server history. Clearing removes every chat in this browser.
        </p>
        {confirming ? (
          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                clearHistory()
                setConfirming(false)
                setOpen(false)
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[hsl(var(--danger))] px-3 py-1.5 text-[0.72rem] font-medium text-white"
            >
              <Trash2 className="h-3 w-3" /> Delete everything
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="rounded-full px-3 py-1.5 text-[0.72rem] text-soft hover:text-ink"
            >
              Keep it
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[hsl(var(--danger))]/25 px-3 py-1.5 text-[0.72rem] font-medium text-[hsl(var(--danger))] transition-colors hover:bg-[hsl(var(--danger))]/[0.08]"
          >
            <Trash2 className="h-3 w-3" /> Clear all chats
          </button>
        )}
      </div>

      <p className="mt-4 text-[0.68rem] leading-relaxed text-soft/75">
        Ocita is an AI companion, not a therapist or a crisis service. If you are in danger, call your
        local emergency number. Find free helplines at{' '}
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
