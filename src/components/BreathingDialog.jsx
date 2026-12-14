import React from 'react'
import { Pause, Play, RotateCcw, ArrowRight, Check } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore.ts'
import { Modal } from '@/components/Modal.jsx'
import { cn } from '@/lib/utils'

const PHASES = [
  { key: 'inhale', label: 'Breathe in', secs: 4 },
  { key: 'hold', label: 'Hold softly', secs: 7 },
  { key: 'exhale', label: 'Breathe out', secs: 8 },
]
const CYCLE = 19

const GROUNDING_STEPS = [
  { count: 5, sense: 'See', prompt: 'Name 5 quiet details around your desk or room right now.' },
  { count: 4, sense: 'Touch', prompt: 'Notice 4 things you can physically feel—chair, fabric, cool air, floor.' },
  { count: 3, sense: 'Hear', prompt: 'Listen for 3 distant or soft sounds without judging them.' },
  { count: 2, sense: 'Smell', prompt: 'Catch 2 subtle scents—fresh air, tea, paper, or soap.' },
  { count: 1, sense: 'Breathe', prompt: 'Take 1 slow breath out. Drop your shoulders by half an inch.' },
]

export function BreathingDialog() {
  const open = useAppStore((s) => s.isBreathing)
  const setOpen = useAppStore((s) => s.setBreathing)
  const reduceMotion = useAppStore((s) => s.prefs.reduceMotion)
  const [tab, setTab] = React.useState('breathe')
  const [elapsed, setElapsed] = React.useState(0)
  const [running, setRunning] = React.useState(true)
  const [stepIndex, setStepIndex] = React.useState(0)

  React.useEffect(() => {
    if (!open) return
    setElapsed(0)
    setRunning(true)
    setStepIndex(0)
  }, [open])

  React.useEffect(() => {
    if (!open || !running || tab !== 'breathe') return
    const id = window.setInterval(() => {
      setElapsed((value) => Math.round((value + 0.1) * 10) / 10)
    }, 100)
    return () => window.clearInterval(id)
  }, [open, running, tab])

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

  const grounding = GROUNDING_STEPS[stepIndex]
  const doneGrounding = stepIndex >= GROUNDING_STEPS.length - 1

  return (
    <Modal
      open={open}
      onOpenChange={setOpen}
      title="Peace space"
      description="Take a minute to settle your nervous system before replying or studying."
      className="max-w-xl"
    >
      <div
        role="tablist"
        aria-label="Calming tools"
        className="mb-4 flex gap-1 rounded-xl border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--ink))]/[0.03] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'breathe'}
          onClick={() => setTab('breathe')}
          className={cn(
            'flex-1 rounded-lg px-3 py-1.5 text-[0.78rem] font-medium transition-colors',
            tab === 'breathe' ? 'bg-[hsl(var(--card))] text-ink shadow-soft' : 'text-soft hover:text-ink'
          )}
        >
          4-7-8 Breathing
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'ground'}
          onClick={() => setTab('ground')}
          className={cn(
            'flex-1 rounded-lg px-3 py-1.5 text-[0.78rem] font-medium transition-colors',
            tab === 'ground' ? 'bg-[hsl(var(--card))] text-ink shadow-soft' : 'text-soft hover:text-ink'
          )}
        >
          5-4-3-2-1 Grounding
        </button>
      </div>

      {tab === 'breathe' ? (
        <>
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
        </>
      ) : (
        <>
          <div className="relative flex h-[19rem] flex-col items-center justify-center overflow-hidden rounded-2xl border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--background))]/35 px-6 text-center">
            <div
              className="pointer-events-none absolute inset-0 opacity-45"
              style={{
                background:
                  'radial-gradient(60% 60% at 50% 45%, hsl(var(--mood-a) / 0.28), transparent 72%)',
              }}
              aria-hidden="true"
            />
            <span className="relative z-10 inline-flex items-center gap-2 rounded-full border border-[hsl(var(--accent))]/30 bg-[hsl(var(--accent))]/10 px-3 py-1 font-mono text-[0.72rem] text-ink">
              {grounding.count} · {grounding.sense}
            </span>
            <p className="relative z-10 mt-5 max-w-[30ch] font-serif text-2xl leading-snug text-ink">
              {grounding.prompt}
            </p>
            <div className="relative z-10 mt-7 flex items-center gap-2">
              {GROUNDING_STEPS.map((s, idx) => (
                <button
                  key={s.count}
                  type="button"
                  aria-label={`Step ${s.count}: ${s.sense}`}
                  onClick={() => setStepIndex(idx)}
                  className={cn(
                    'h-2 rounded-full transition-all duration-300',
                    idx === stepIndex
                      ? 'w-7 bg-[hsl(var(--accent))]'
                      : idx < stepIndex
                        ? 'w-2 bg-[hsl(var(--accent))]/45'
                        : 'w-2 bg-[hsl(var(--ink))]/15'
                  )}
                />
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {!doneGrounding ? (
                <button
                  type="button"
                  onClick={() => setStepIndex((i) => Math.min(GROUNDING_STEPS.length - 1, i + 1))}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[hsl(var(--accent))] px-4 py-2 text-[0.78rem] font-medium text-[hsl(var(--accent-foreground))] shadow-soft"
                >
                  Next step <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[hsl(var(--accent))] px-4 py-2 text-[0.78rem] font-medium text-[hsl(var(--accent-foreground))] shadow-soft"
                >
                  <Check className="h-3.5 w-3.5" /> Back to chat
                </button>
              )}
              <button
                type="button"
                onClick={() => setStepIndex(0)}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[0.78rem] text-soft transition-colors hover:text-ink"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restart
              </button>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[0.78rem] text-soft transition-colors hover:text-ink"
            >
              Close
            </button>
          </div>
        </>
      )}
    </Modal>
  )
}

export default BreathingDialog
