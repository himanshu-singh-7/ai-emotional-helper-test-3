import React from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore.ts'
import { Modal } from '@/components/Modal.jsx'
import { cn } from '@/lib/utils'

const PHASES = [
  { key: 'inhale', label: 'Breathe in', secs: 4 },
  { key: 'hold', label: 'Hold softly', secs: 7 },
  { key: 'exhale', label: 'Breathe out', secs: 8 },
]
const CYCLE = 19

export function BreathingDialog() {
  const open = useAppStore((s) => s.isBreathing)
  const setOpen = useAppStore((s) => s.setBreathing)
  const reduceMotion = useAppStore((s) => s.prefs.reduceMotion)
  const [elapsed, setElapsed] = React.useState(0)
  const [running, setRunning] = React.useState(true)

  React.useEffect(() => {
    if (!open) return
    setElapsed(0)
    setRunning(true)
  }, [open])

  React.useEffect(() => {
    if (!open || !running) return
    const id = window.setInterval(() => {
      setElapsed((value) => Math.round((value + 0.1) * 10) / 10)
    }, 100)
    return () => window.clearInterval(id)
  }, [open, running])

  const cycle = elapsed % CYCLE
  const phase = cycle < 4 ? 0 : cycle < 11 ? 1 : 2
  const phaseStart = phase === 0 ? 0 : phase === 1 ? 4 : 11
  const phaseLen = PHASES[phase].secs
  const progress = Math.min(1, (cycle - phaseStart) / phaseLen)
  const remaining = Math.max(1, Math.ceil(phaseLen - (cycle - phaseStart)))
  const eased = progress * progress * (3 - 2 * progress)
  const scale = reduceMotion
    ? 1.2
    : phase === 0
      ? 1 + 0.34 * eased
      : phase === 1
        ? 1.34
        : 1.34 - 0.34 * eased

  return (
    <Modal
      open={open}
      onOpenChange={setOpen}
      title="Breathe with me"
      description="A 4-7-8 rhythm. If the hold feels long, let it go sooner. There is no wrong way to do this."
      className="max-w-xl"
    >
      <p className="sr-only" aria-live="polite">
        {PHASES[phase].label}, {remaining} seconds
      </p>

      <div className="relative flex h-[19rem] items-center justify-center overflow-hidden rounded-2xl border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--background))]/35">
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background:
              'radial-gradient(50% 50% at 50% 50%, hsl(var(--mood-a) / 0.35), transparent 70%)',
          }}
          aria-hidden="true"
        />
        <div className="relative flex items-center justify-center">
          <span
            className="absolute rounded-full border border-[hsl(var(--accent))]/20"
            style={{
              width: 250,
              height: 250,
              transform: `scale(${scale * 1.12})`,
              transition: 'transform 140ms linear',
            }}
            aria-hidden="true"
          />
          <span
            className="absolute rounded-full border border-[hsl(var(--accent))]/30"
            style={{
              width: 210,
              height: 210,
              transform: `scale(${scale})`,
              transition: 'transform 140ms linear',
              background:
                'radial-gradient(circle at 42% 35%, hsl(var(--mood-a) / 0.5), hsl(var(--mood-b) / 0.24) 62%, transparent 72%)',
            }}
            aria-hidden="true"
          />
          <div className="relative z-10 flex flex-col items-center">
            <span className="font-serif text-6xl tabular-nums leading-none tracking-tight text-ink">
              {remaining}
            </span>
            <span className="mt-2 text-[0.8rem] font-medium text-soft">
              {running ? PHASES[phase].label : 'Paused'}
            </span>
          </div>
        </div>

        <p className="absolute bottom-4 left-0 right-0 text-center text-[0.68rem] text-soft/70">
          {reduceMotion ? 'Motion is reduced. Follow the numbers.' : 'Follow the circle. Let it lead.'}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((v) => !v)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[0.78rem] font-medium transition-colors',
              running
                ? 'bg-[hsl(var(--ink))]/[0.08] text-ink hover:bg-[hsl(var(--ink))]/[0.12]'
                : 'bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]'
            )}
          >
            {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {running ? 'Pause' : 'Resume'}
          </button>
          <button
            type="button"
            onClick={() => setElapsed(0)}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[0.78rem] text-soft transition-colors hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Start over
          </button>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-[0.78rem] text-soft transition-colors hover:text-ink"
        >
          I’m done
        </button>
      </div>
    </Modal>
  )
}

export default BreathingDialog
