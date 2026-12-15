import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Pause, Play, RotateCcw, ArrowRight, Check } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore.ts'
import { Modal } from '@/components/Modal.jsx'
import { EASE_OUT, SPRING_SNAPPY } from '@/lib/motion.ts'
import { cn } from '@/lib/utils'

const PHASES = [
  { key: 'inhale', label: 'Breathe in', secs: 4 },
  { key: 'hold', label: 'Hold', secs: 7 },
  { key: 'exhale', label: 'Breathe out', secs: 8 },
]
const CYCLE = 19

const GROUNDING_STEPS = [
  { count: 5, sense: 'See', prompt: 'Name 5 quiet details around your desk or room right now.' },
  { count: 4, sense: 'Touch', prompt: 'Notice 4 things you can physically feel — chair, fabric, cool air, floor.' },
  { count: 3, sense: 'Hear', prompt: 'Listen for 3 distant or soft sounds without judging them.' },
  { count: 2, sense: 'Smell', prompt: 'Catch 2 subtle scents — fresh air, tea, paper, or soap.' },
  { count: 1, sense: 'Breathe', prompt: 'Take 1 slow breath out. Drop your shoulders slightly.' },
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
    ? 1.12
    : phase === 0
      ? 1 + 0.3 * eased
      : phase === 1
        ? 1.3
        : 1.3 - 0.3 * eased

  const grounding = GROUNDING_STEPS[stepIndex]
  const doneGrounding = stepIndex >= GROUNDING_STEPS.length - 1

  return (
    <Modal
      open={open}
      onOpenChange={setOpen}
      title="Breathing & grounding"
      description="Take a minute to settle before replying or studying."
      className="max-w-xl"
    >
      <div
        role="tablist"
        aria-label="Calming tools"
        className="mb-4 flex gap-1 rounded-lg border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))] p-1"
      >
        {[
          { id: 'breathe', label: '4-7-8 Breathing' },
          { id: 'ground', label: '5-4-3-2-1 Grounding' },
        ].map((item) => {
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={cn(
                'relative h-8 flex-1 rounded-sm px-3 text-[0.8125rem] font-medium transition-colors duration-150',
                active ? 'text-ink' : 'text-soft hover:text-ink'
              )}
            >
              {active && (
                <motion.span
                  layoutId="breathing-tab-pill"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-sm bg-[hsl(var(--card))] shadow-soft"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">{item.label}</span>
            </button>
          )
        })}
      </div>

      <AnimatePresence mode="wait">
        {tab === 'breathe' ? (
          <motion.div
            key="breathe-panel"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
          >
            <p className="sr-only" aria-live="polite">
              {PHASES[phase].label}, {remaining} seconds
            </p>

            <div className="relative flex h-[18rem] items-center justify-center overflow-hidden rounded-xl border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--background))]">
              <div className="relative flex items-center justify-center">
                <span
                  className="absolute rounded-full border border-[hsl(var(--ink))]/[0.1]"
                  style={{
                    width: 224,
                    height: 224,
                    transform: `scale(${scale * 1.1})`,
                    transition: 'transform 140ms linear',
                  }}
                  aria-hidden="true"
                />
                <span
                  className="absolute rounded-full border border-[hsl(var(--accent))]/40 bg-[hsl(var(--accent))]/[0.08]"
                  style={{
                    width: 192,
                    height: 192,
                    transform: `scale(${scale})`,
                    transition: 'transform 140ms linear',
                  }}
                  aria-hidden="true"
                />
                <div className="relative z-10 flex flex-col items-center">
                  <span className="font-serif text-[3.5rem] tabular-nums leading-none tracking-tight text-ink">
                    {remaining}
                  </span>
                  <span className="mt-2 text-[0.8125rem] font-medium text-soft">
                    {running ? PHASES[phase].label : 'Paused'}
                  </span>
                </div>
              </div>

              <p className="absolute bottom-3.5 left-0 right-0 text-center text-[0.75rem] text-muted-ink">
                {reduceMotion ? 'Motion reduced — follow the count' : 'Follow the ring at your own pace'}
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRunning((v) => !v)}
                  className={cn(
                    'press-scale inline-flex h-9 items-center gap-2 rounded-md px-3.5 text-[0.8125rem] font-medium transition-colors duration-150',
                    running
                      ? 'bg-[hsl(var(--ink))]/[0.08] text-ink hover:bg-[hsl(var(--ink))]/[0.14]'
                      : 'bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))] shadow-inset'
                  )}
                >
                  {running ? (
                    <Pause className="h-4 w-4" strokeWidth={1.5} />
                  ) : (
                    <Play className="h-4 w-4" strokeWidth={1.5} />
                  )}
                  <span>{running ? 'Pause' : 'Resume'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setElapsed(0)}
                  className="inline-flex h-9 items-center gap-2 rounded-md px-3 text-[0.8125rem] text-soft transition-colors duration-150 hover:bg-[hsl(var(--ink))]/[0.05] hover:text-ink"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
                  <span>Restart</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="h-9 rounded-md px-3 text-[0.8125rem] text-soft transition-colors duration-150 hover:text-ink"
              >
                Done
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="ground-panel"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
          >
            <div className="relative flex h-[18rem] flex-col items-center justify-center overflow-hidden rounded-xl border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--background))] px-6 text-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={grounding.count}
                  initial={{ opacity: 0, y: 8, filter: 'blur(2px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -6, filter: 'blur(2px)' }}
                  transition={{ duration: 0.22, ease: EASE_OUT }}
                  className="flex flex-col items-center"
                >
                  <span className="inline-flex items-center gap-2 rounded-md border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] px-2.5 py-1 font-mono text-[0.75rem] tabular-nums text-soft">
                    {grounding.count} · {grounding.sense}
                  </span>
                  <p className="mt-5 max-w-[30ch] font-serif text-[1.5rem] leading-snug text-ink">
                    {grounding.prompt}
                  </p>
                </motion.div>
              </AnimatePresence>

              <div className="mt-6 flex items-center gap-1.5">
                {GROUNDING_STEPS.map((s, idx) => (
                  <button
                    key={s.count}
                    type="button"
                    aria-label={`Step ${s.count}: ${s.sense}`}
                    onClick={() => setStepIndex(idx)}
                    className={cn(
                      'h-1.5 w-6 rounded-full transition-colors duration-150',
                      idx === stepIndex
                        ? 'bg-[hsl(var(--accent))]'
                        : idx < stepIndex
                          ? 'bg-[hsl(var(--accent))]/45'
                          : 'bg-[hsl(var(--ink))]/[0.14]'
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
                    className="press-scale inline-flex h-9 items-center gap-2 rounded-md bg-[hsl(var(--accent))] px-3.5 text-[0.8125rem] font-medium text-[hsl(var(--accent-foreground))] shadow-inset"
                  >
                    <span>Next step</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="press-scale inline-flex h-9 items-center gap-2 rounded-md bg-[hsl(var(--accent))] px-3.5 text-[0.8125rem] font-medium text-[hsl(var(--accent-foreground))] shadow-inset"
                  >
                    <Check className="h-4 w-4" strokeWidth={1.5} />
                    <span>Back to chat</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setStepIndex(0)}
                  className="inline-flex h-9 items-center gap-2 rounded-md px-3 text-[0.8125rem] text-soft transition-colors duration-150 hover:bg-[hsl(var(--ink))]/[0.05] hover:text-ink"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
                  <span>Restart</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="h-9 rounded-md px-3 text-[0.8125rem] text-soft transition-colors duration-150 hover:text-ink"
              >
                Close
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Modal>
  )
}

export default BreathingDialog
