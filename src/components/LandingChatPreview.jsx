import React from 'react'
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion'
import {
  ArrowUp,
  ArrowUpRight,
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clapperboard,
  FileText,
  Gamepad2,
  ListChecks,
  Play,
  SlidersHorizontal,
  Wind,
} from 'lucide-react'
import { PresenceMark } from '@/components/Brand.jsx'
import { ACCORDION_MOTION, EASE_OUT, SPRING_GENTLE, SPRING_SNAPPY, SPRING_TILT } from '@/lib/motion.ts'
import { cn } from '@/lib/utils'

const SAMPLE_THREADS = [
  {
    id: 'exams',
    label: 'Exam freeze',
    mood: 'Overwhelmed',
    moodColor: '215 72% 56%',
    time: '01:42',
    student:
      'I have two midterms Friday and I have been staring at the same lecture slide for an hour.',
    thinking:
      'Student is in freeze/overload, not laziness. Avoid planning lists right now; normalize the stall and shrink the horizon to 15 minutes or a breathing reset.',
    ocita:
      "Staring at one slide for an hour drains your brain because you're hitting overload. We don't have to fix Friday tonight. Want to shrink the next 15 minutes to one small thing, or take a 1-minute breath first?",
    options: ['Pick one 15-min step', 'Just let me vent first'],
    inviteBreathing: true,
    starterDraft: 'Exams are piling up and I am frozen',
  },
  {
    id: 'sleep',
    label: '2am insomnia',
    mood: 'Anxious',
    moodColor: '34 78% 56%',
    time: '02:14',
    student:
      'I am exhausted but my brain keeps replaying every awkward thing I said today.',
    thinking:
      'Flight/rumination loop at 2am. Offer a low-demand physiological downshift (4-7-8 breathing or quiet chess distraction).',
    ocita:
      'Replaying conversations at 2am usually means your nervous system is still on high alert even though your body is done. Would a quiet 4-7-8 breathing reset help right now, or a calm game of chess to give your mind somewhere steady to land?',
    options: ['Brain-dump tonight', 'Just keep me company'],
    inviteGame: 'chess',
    inviteBreathing: true,
    starterDraft: 'I cannot switch my brain off tonight',
  },
  {
    id: 'video',
    label: 'Code a 2-min video',
    mood: 'Calm',
    moodColor: '162 60% 45%',
    time: '22:08',
    student: 'Make a programmatic video explaining binary search step by step.',
    thinking:
      'Student wants a visual walkthrough of binary search. Organize into three crisp scenes: sorted array bounds, midpoint halving, and logarithmic scaling.',
    ocita:
      'Coded a 3-scene explainer video for Binary Search and opened it in your Canvas on the right. You can scrub scenes, edit the JavaScript live, or export as WebM.',
    options: ['Add a Python trace scene', 'Quiz me on time complexity'],
    inviteBreathing: false,
    starterDraft: 'Make a programmatic video explaining binary search',
  },
  {
    id: 'compare',
    label: 'Comparison loop',
    mood: 'Low',
    moodColor: '214 48% 58%',
    time: '23:18',
    student:
      'Everyone in my lab group already has internships lined up and I feel miles behind.',
    thinking:
      'Low mood driven by social comparison. Do not force silver linings; validate the sting and ask gently which weight is heaviest.',
    ocita:
      "Watching everyone else's highlight reel while you are still finding your footing stings. That comparison loop gets loud late at night. Which part feels heaviest right now: the timeline, or feeling like you are carrying it alone?",
    options: ['The timeline pressure', 'Feeling behind socially'],
    inviteBreathing: false,
    starterDraft: 'Everyone else seems ahead of me',
  },
]

const SHOWCASE_THREADS = [
  SAMPLE_THREADS[1], // 2am insomnia first so Section 2 is distinct from Hero's Exam freeze
  SAMPLE_THREADS[2], // Code a 2-min video
  SAMPLE_THREADS[3], // Comparison loop
  SAMPLE_THREADS[0], // Exam freeze
]

const HERO_MODES = [
  { id: 'chat', label: 'Emotional chat', shortLabel: 'Chat', icon: Wind },
  { id: 'video', label: 'Video Studio', shortLabel: 'Video', icon: Clapperboard },
  { id: 'slides', label: 'Smart Slides', shortLabel: 'Slides', icon: FileText },
  { id: 'quiz', label: 'Quiz', shortLabel: 'Quiz', icon: ListChecks },
]

function AnimatedBinarySearchPreview({ reduceMotion }) {
  const [step, setStep] = React.useState(0)
  const values = [4, 9, 14, 21, 28, 35, 44, 58]
  const target = 35
  const states = [
    { lo: 0, mid: 3, hi: 7, note: 'Scene 1: Check midpoint 21 < 35, discard left half' },
    { lo: 4, mid: 5, hi: 7, note: 'Scene 2: Check midpoint 35 == 35, found in 2 steps' },
    { lo: 5, mid: 5, hi: 5, note: 'Scene 3: 1,000,000 items take at most 20 steps' },
  ]

  React.useEffect(() => {
    if (reduceMotion) return
    const id = setInterval(() => setStep((s) => (s + 1) % states.length), 2600)
    return () => clearInterval(id)
  }, [reduceMotion, states.length])

  const active = states[step]

  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-slate-700/70 bg-[#0b101b] p-3.5 text-[#edf2fb]">
      <div className="flex items-center justify-between gap-2 text-[0.72rem]">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#7ab8ff]">
          <Clapperboard className="h-3.5 w-3.5" />
          <span>Binary Search · 1280×720</span>
        </span>
        <span className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[0.65rem] text-[#cbd5e1]">
          Warm Rhodes + SFX
        </span>
      </div>

      <div className="my-3 grid grid-cols-8 gap-1.5">
        {values.map((val, idx) => {
          const inRange = idx >= active.lo && idx <= active.hi
          const isMid = idx === active.mid
          const found = isMid && val === target
          return (
            <div
              key={val}
              className={cn(
                'flex h-10 flex-col items-center justify-center rounded-md border font-mono text-[0.8rem] font-semibold transition-all duration-300',
                found
                  ? 'border-[#34d399] bg-[#34d399]/20 text-[#6ee7b7]'
                  : isMid
                    ? 'border-[#60a5fa] bg-[#60a5fa]/25 text-white'
                    : inRange
                      ? 'border-slate-500/45 bg-[#182338] text-[#eef2f7]'
                      : 'border-slate-700/45 bg-[#101726] text-[#64748b] opacity-65'
              )}
            >
              <span>{val}</span>
            </div>
          )
        })}
      </div>

      {/* Mini Remotion-style Multi-Track Timeline Preview */}
      <div className="space-y-1.5 rounded-lg border border-white/10 bg-[#080c15] p-2">
        <div className="grid grid-cols-3 gap-1 text-[0.65rem]">
          {['1. Bounds', '2. Midpoint', '3. O(log n)'].map((lbl, idx) => (
            <div
              key={lbl}
              className={cn(
                'truncate rounded border px-1.5 py-0.5 font-medium',
                idx === step
                  ? 'border-[#60a5fa] bg-[#60a5fa]/20 text-white'
                  : 'border-white/10 bg-white/[0.03] text-[#94a3b8]'
              )}
            >
              {lbl}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 pt-0.5">
          <span className="flex h-5 w-5 items-center justify-center rounded bg-[#60a5fa] text-[#09101d]">
            <Play className="ml-0.5 h-2.5 w-2.5" fill="currentColor" />
          </span>
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-[#60a5fa] transition-all duration-500"
              style={{ width: `${((step + 1) / states.length) * 100}%` }}
            />
          </div>
          <span className="font-mono text-[0.6875rem] tabular-nums text-[#cbd5e1]">
            0:0{(step + 1) * 5} / 0:15
          </span>
        </div>
        <p className="truncate text-[0.72rem] text-[#cbd5e1]">{active.note}</p>
      </div>
    </div>
  )
}

export function HeroAppPreview({ onOpenChat, reduceMotion = false }) {
  const [mode, setMode] = React.useState('chat')
  const [heroDraft, setHeroDraft] = React.useState('')
  const [thinkingOpen, setThinkingOpen] = React.useState(false)
  const containerRef = React.useRef(null)
  const osReduce = useReducedMotion()
  const disabled = reduceMotion || osReduce

  const pointerRx = useMotionValue(0)
  const pointerRy = useMotionValue(0)
  const smoothRx = useSpring(pointerRx, SPRING_TILT)
  const smoothRy = useSpring(pointerRy, SPRING_TILT)

  const handleMove = (e) => {
    if (disabled) return
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    pointerRx.set(Math.max(-2.5, Math.min(2.5, -ny * 4)))
    pointerRy.set(Math.max(-3, Math.min(3, nx * 4.5)))
  }

  const reset = () => {
    pointerRx.set(0)
    pointerRy.set(0)
  }

  const videoThread = SAMPLE_THREADS[2]
  const chatThread = SAMPLE_THREADS[0]
  const activeThread = mode === 'video' ? videoThread : chatThread

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMove}
      onMouseLeave={reset}
      className="w-full [perspective:1400px]"
    >
      <motion.div
        style={
          disabled
            ? undefined
            : {
                rotateX: smoothRx,
                rotateY: smoothRy,
                transformStyle: 'preserve-3d',
              }
        }
        className="overflow-hidden rounded-2xl border border-slate-300/90 bg-white shadow-[0_14px_38px_-18px_rgba(15,23,42,0.12)] will-change-transform dark:border-white/[0.15] dark:bg-[#101520] dark:shadow-[0_32px_80px_-20px_rgba(0,0,0,0.78),0_0_0_1px_rgba(255,255,255,0.03)]"
      >
        {/* Top window chrome + unified tab hierarchy */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/90 bg-[#f8fafc] px-3.5 py-2 dark:border-white/[0.08] dark:bg-[#0d111a] sm:px-4 sm:py-2.5">
          <div className="flex items-center gap-2">
            <PresenceMark
              size={22}
              className="text-[#2563eb] dark:text-[#6ba8ea]"
              alive={!disabled}
            />
            <span className="text-[0.8125rem] font-semibold text-[#0f172a] dark:text-[#eef2f7]">
              Ocita
            </span>
            <span className="hidden text-[0.75rem] text-[#475569] dark:text-[#94a3b8] sm:inline">
              Live Workspace
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Preview workspace mode"
            className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-100/90 p-0.5 dark:border-white/[0.08] dark:bg-[#141b29]"
          >
            {HERO_MODES.map((m) => {
              const active = mode === m.id
              const Icon = m.icon
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMode(m.id)}
                  className={cn(
                    'relative inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-[0.75rem] font-medium transition-colors',
                    active
                      ? 'text-[#0f172a] dark:text-[#eef2f7]'
                      : 'text-[#475569] hover:text-[#0f172a] dark:text-[#94a3b8] dark:hover:text-[#eef2f7]'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="hero-mode-pill"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 rounded-md bg-white shadow-sm dark:bg-[#1e293b]"
                      aria-hidden="true"
                    />
                  )}
                  <Icon
                    className={cn(
                      'relative z-10 h-3.5 w-3.5 shrink-0',
                      active && 'text-[#2563eb] dark:text-[#6ba8ea]'
                    )}
                    strokeWidth={1.7}
                  />
                  <span className="relative z-10 sm:hidden">{m.shortLabel}</span>
                  <span className="relative z-10 hidden sm:inline">{m.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* App body */}
        <div className="grid md:grid-cols-[204px_1fr]">
          {/* Compact Sidebar */}
          <aside className="hidden border-r border-slate-200/90 bg-[#f8fafc] p-3 dark:border-white/[0.08] dark:bg-[#0c1018] md:flex md:flex-col">
            <p className="px-2 pb-2 text-[0.75rem] font-medium text-[#475569] dark:text-[#94a3b8]">
              Recent
            </p>
            <div className="space-y-1">
              {[SAMPLE_THREADS[0], SAMPLE_THREADS[2], SAMPLE_THREADS[3]].map((item) => {
                const isSelected =
                  (mode === 'video' && item.id === 'video') ||
                  (mode !== 'video' && item.id === 'exams')
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMode(item.id === 'video' ? 'video' : 'chat')}
                    className={cn(
                      'flex w-full flex-col rounded-md px-2.5 py-2 text-left transition-colors duration-150',
                      isSelected
                        ? 'bg-slate-200/75 text-[#0f172a] dark:bg-white/[0.09] dark:text-[#eef2f7]'
                        : 'text-[#334155] hover:bg-slate-200/45 hover:text-[#0f172a] dark:text-[#a6b1c4] dark:hover:bg-white/[0.04] dark:hover:text-[#eef2f7]'
                    )}
                  >
                    <span className="truncate text-[0.8125rem] font-medium">{item.label}</span>
                    <span className="mt-0.5 font-mono text-[0.7rem] tabular-nums text-[#475569] dark:text-[#8490a6]">
                      {item.time}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="mt-auto space-y-1 border-t border-slate-200/90 pt-3 dark:border-white/[0.08]">
              <div className="flex items-center gap-2 px-2 py-1 text-[0.75rem] text-[#334155] dark:text-[#a6b1c4]">
                <SlidersHorizontal
                  className="h-3.5 w-3.5 text-[#475569] dark:text-[#8490a6]"
                  strokeWidth={1.6}
                />
                <span>Steady pace</span>
              </div>
            </div>
          </aside>

          {/* Main Workspace Area */}
          <div className="flex flex-col justify-between bg-white p-3.5 dark:bg-[#101520] sm:p-5">
            <AnimatePresence mode="wait">
              {mode === 'video' ? (
                <motion.div
                  key="hero-mode-video"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  className="grid gap-4 lg:grid-cols-[1fr_1.05fr]"
                >
                  <div className="space-y-3">
                    <div className="flex justify-end">
                      <div className="max-w-[90%] rounded-xl rounded-br-sm border border-slate-200 bg-slate-100 px-3.5 py-2 text-[0.8125rem] text-[#0f172a] dark:border-white/[0.08] dark:bg-[#182030] dark:text-[#eef2f7]">
                        {videoThread.student}
                      </div>
                    </div>
                    <div className="flex gap-2.5">
                      <PresenceMark size={22} className="mt-0.5 text-[#2563eb] dark:text-[#6ba8ea]" />
                      <div className="min-w-0 flex-1 space-y-2">
                        <button
                          type="button"
                          onClick={() => setThinkingOpen((v) => !v)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[0.75rem] font-medium text-[#334155] dark:border-white/[0.1] dark:bg-[#151c2b] dark:text-[#cbd5e1]"
                        >
                          <Brain className="h-3 w-3 text-[#2563eb] dark:text-[#6ba8ea]" />
                          <span>Thinking</span>
                          {thinkingOpen ? (
                            <ChevronDown className="h-3 w-3" />
                          ) : (
                            <ChevronRight className="h-3 w-3" />
                          )}
                        </button>
                        <AnimatePresence initial={false}>
                          {thinkingOpen && (
                            <motion.div {...ACCORDION_MOTION} className="overflow-hidden">
                              <p className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-[0.75rem] leading-relaxed text-[#334155] dark:border-white/[0.08] dark:bg-[#141b29] dark:text-[#b4bfd2]">
                                {videoThread.thinking}
                              </p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                        <p className="text-[0.8125rem] leading-[1.6] text-[#1e293b] dark:text-[#d6dfec]">
                          {videoThread.ocita}
                        </p>
                      </div>
                    </div>
                  </div>
                  <AnimatedBinarySearchPreview reduceMotion={disabled} />
                </motion.div>
              ) : mode === 'slides' ? (
                <motion.div
                  key="hero-mode-slides"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  className="grid gap-4 lg:grid-cols-[0.95fr_1.1fr]"
                >
                  <div className="space-y-3">
                    <div className="flex justify-end">
                      <div className="max-w-[90%] rounded-xl rounded-br-sm border border-slate-200 bg-slate-100 px-3.5 py-2 text-[0.8125rem] text-[#0f172a] dark:border-white/[0.08] dark:bg-[#182030] dark:text-[#eef2f7]">
                        Turn my cellular respiration notes into a clean presentation.
                      </div>
                    </div>
                    <div className="flex gap-2.5">
                      <PresenceMark size={22} className="mt-0.5 text-[#2563eb] dark:text-[#6ba8ea]" />
                      <p className="text-[0.8125rem] leading-[1.6] text-[#1e293b] dark:text-[#d6dfec]">
                        Built a 6-slide deck mixing cover, metrics, comparison, and step layouts. Switch any slide layout or export to HTML on the right.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-white/[0.1] dark:bg-[#0c111d]">
                    <div className="flex items-center justify-between text-[0.7rem] text-[#475569] dark:text-[#94a3b8]">
                      <span>Aerobic vs Anaerobic</span>
                      <span className="font-mono">03 / 06 · Compare</span>
                    </div>
                    <h4 className="mt-2 font-serif text-[1.125rem] font-medium text-[#0f172a] dark:text-[#eef2f7]">
                      Where the ATP yield actually comes from
                    </h4>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-[0.72rem]">
                      <div className="rounded-lg border border-slate-200 bg-white p-2.5 dark:border-[#22304b] dark:bg-[#121a2b]">
                        <p className="font-semibold text-[#2563eb] dark:text-[#7ab8ff]">Aerobic</p>
                        <p className="mt-1 font-mono text-[0.875rem] font-semibold tabular-nums text-[#0f172a] dark:text-[#eef2f7]">
                          30-32 ATP
                        </p>
                        <p className="mt-0.5 text-[#475569] dark:text-[#9aa7bf]">Uses oxygen · slower</p>
                      </div>
                      <div className="rounded-lg border border-slate-200 bg-white p-2.5 dark:border-[#22304b] dark:bg-[#0f1624]">
                        <p className="font-semibold text-[#0f172a] dark:text-[#eef2f7]">Fermentation</p>
                        <p className="mt-1 font-mono text-[0.875rem] font-semibold tabular-nums text-[#0f172a] dark:text-[#eef2f7]">
                          2 ATP
                        </p>
                        <p className="mt-0.5 text-[#475569] dark:text-[#9aa7bf]">No oxygen · fast burst</p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : mode === 'quiz' ? (
                <motion.div
                  key="hero-mode-quiz"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  className="grid gap-4 lg:grid-cols-[1fr_1.05fr]"
                >
                  <div className="space-y-3">
                    <div className="flex justify-end">
                      <div className="space-y-2 rounded-xl rounded-br-sm border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-[0.8125rem] text-[#0f172a] dark:border-white/[0.08] dark:bg-[#182030] dark:text-[#eef2f7]">
                        <span className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-white px-2 py-0.5 text-[0.75rem] font-medium text-[#2563eb] dark:border-white/[0.08] dark:bg-[#0f1624] dark:text-[#6ba8ea]">
                          <FileText className="h-3 w-3" />
                          <span>neuro_lecture_4.pdf (14p)</span>
                        </span>
                        <p>Quiz me on action potentials before my lab.</p>
                      </div>
                    </div>
                    <div className="flex gap-2.5">
                      <PresenceMark size={22} className="mt-0.5 text-[#2563eb] dark:text-[#6ba8ea]" />
                      <p className="text-[0.8125rem] leading-[1.6] text-[#1e293b] dark:text-[#d6dfec]">
                        Built a 6-question practice quiz straight from your lecture notes and opened it in the side Canvas. Take it at your own pace.
                      </p>
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-white/[0.1] dark:bg-[#0d121d]">
                    <div className="flex items-center justify-between text-[0.75rem] text-[#475569] dark:text-[#94a3b8]">
                      <span className="font-mono">Question 2 / 6</span>
                      <span>Action Potentials</span>
                    </div>
                    <p className="mt-2 text-[0.875rem] font-medium text-[#0f172a] dark:text-[#eef2f7]">
                      Which ion channel opens rapidly during the depolarization phase?
                    </p>
                    <div className="mt-3 space-y-1.5 text-[0.8125rem]">
                      <div className="flex items-center gap-2 rounded-lg border border-emerald-600/45 bg-emerald-500/12 px-3 py-1.5 font-medium text-[#0f172a] dark:text-[#eef2f7]">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>Voltage-gated Na+ channels</span>
                      </div>
                      <div className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[#334155] dark:border-white/[0.08] dark:bg-[#141b29] dark:text-[#a6b1c4]">
                        Voltage-gated K+ leak channels
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="hero-mode-chat"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  className="space-y-3 sm:space-y-4"
                >
                  <div className="flex justify-end">
                    <div className="max-w-[86%] rounded-xl rounded-br-sm border border-slate-200 bg-slate-100 px-3.5 py-2 text-[0.8125rem] leading-relaxed text-[#0f172a] dark:border-white/[0.08] dark:bg-[#182030] dark:text-[#eef2f7] sm:max-w-[82%] sm:px-4 sm:py-2.5 sm:text-[0.875rem]">
                      {activeThread.student}
                    </div>
                  </div>

                  <div className="flex gap-2.5 sm:gap-3">
                    <span className="mt-0.5 shrink-0 text-[#2563eb] dark:text-[#6ba8ea]">
                      <PresenceMark size={24} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-center gap-2">
                        <span className="text-[0.8125rem] font-medium text-[#0f172a] dark:text-[#eef2f7]">
                          Ocita
                        </span>
                        <span className="font-mono text-[0.75rem] tabular-nums text-[#475569] dark:text-[#8490a6]">
                          {activeThread.time}
                        </span>
                      </div>
                      <p className="text-[0.8125rem] leading-[1.6] text-[#1e293b] dark:text-[#d6dfec] sm:text-[0.875rem] sm:leading-[1.65]">
                        {activeThread.ocita}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5 sm:mt-3 sm:gap-2">
                        {activeThread.options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => onOpenChat(opt)}
                            className="rounded-md border border-slate-300/90 bg-slate-50 px-2.5 py-1 text-[0.75rem] font-medium text-[#1e293b] transition-colors duration-150 hover:border-slate-400 hover:bg-slate-100 dark:border-white/[0.12] dark:bg-[#151c2b] dark:text-[#d6dfec] dark:hover:border-white/25 dark:hover:text-white sm:px-3 sm:py-1.5"
                          >
                            {opt}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => onOpenChat('Can we do a 1-minute breathing reset?')}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300/90 bg-slate-50 px-2.5 py-1 text-[0.75rem] font-medium text-[#1e293b] transition-colors duration-150 hover:border-slate-400 hover:bg-slate-100 dark:border-white/[0.12] dark:bg-[#151c2b] dark:text-[#d6dfec] dark:hover:border-white/25 dark:hover:text-white sm:px-3 sm:py-1.5"
                        >
                          <Wind
                            className="h-3.5 w-3.5 text-[#2563eb] dark:text-[#6ba8ea]"
                            strokeWidth={1.65}
                          />
                          <span>1-min breathing pause</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Real interactive prompt input bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const fallbackDraft =
                  mode === 'slides'
                    ? 'Make a slide presentation on cellular respiration'
                    : mode === 'quiz'
                      ? 'Make an interactive quiz on action potentials'
                      : activeThread.starterDraft
                onOpenChat(heroDraft.trim() || fallbackDraft)
              }}
              className="mt-4 flex items-center gap-2 rounded-xl border border-slate-300/90 bg-slate-50 px-3 py-1.5 focus-within:border-[#2563eb] dark:border-white/[0.12] dark:bg-[#0c1018] dark:focus-within:border-[#6ba8ea] sm:mt-5 sm:py-2"
            >
              <input
                type="text"
                value={heroDraft}
                onChange={(e) => setHeroDraft(e.target.value)}
                placeholder={
                  mode === 'video'
                    ? 'Describe a concept to animate in Video Studio...'
                    : mode === 'slides'
                      ? 'Topic or notes for a Smart Slides deck...'
                      : mode === 'quiz'
                        ? 'Paste lecture notes or pick a quiz topic...'
                        : 'Write what is on your mind...'
                }
                aria-label="Try a prompt in Ocita"
                className="min-w-0 flex-1 bg-transparent text-[0.8125rem] text-[#0f172a] outline-none placeholder:text-[#475569] dark:text-[#eef2f7] dark:placeholder:text-[#8490a6]"
              />
              <button
                type="submit"
                aria-label="Open prompt in Ocita"
                className="inline-flex h-7 items-center gap-1 rounded-md bg-[#0f172a] px-2.5 text-[0.75rem] font-medium text-white transition-opacity hover:opacity-90 dark:bg-[#eef2f7] dark:text-[#0b0e14]"
              >
                <span>Open</span>
                <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.85} />
              </button>
            </form>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export function InteractiveChatShowcase({ onOpenChat }) {
  const [activeId, setActiveId] = React.useState(SHOWCASE_THREADS[0].id)
  const [showThinking, setShowThinking] = React.useState(false)
  const active = SHOWCASE_THREADS.find((t) => t.id === activeId) || SHOWCASE_THREADS[0]

  return (
    <div className="grid gap-8 lg:grid-cols-[280px_1fr] lg:items-start">
      <div className="flex flex-row gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
        {SHOWCASE_THREADS.map((item) => {
          const isSelected = item.id === activeId
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveId(item.id)
                setShowThinking(false)
              }}
              className={cn(
                'relative flex shrink-0 items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors duration-150 lg:w-full',
                isSelected
                  ? 'border-[#2563eb]/60 border-l-[3px] border-l-[#2563eb] text-[#0f172a] dark:border-[#6ba8ea]/50 dark:border-l-[#6ba8ea] dark:text-[#eef2f7]'
                  : 'border-slate-300/80 bg-slate-50/90 text-[#334155] hover:border-slate-400 hover:text-[#0f172a] dark:border-white/[0.09] dark:bg-[#0e121b] dark:text-[#a6b1c4] dark:hover:border-white/25 dark:hover:text-[#eef2f7]'
              )}
            >
              {isSelected && (
                <motion.span
                  layoutId="showcase-active-tab"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-xl bg-white shadow-soft dark:bg-[#131926] dark:shadow-none"
                  aria-hidden="true"
                />
              )}
              <div className="relative z-10">
                <p className="text-[0.875rem] font-medium">{item.label}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[0.75rem] text-[#475569] dark:text-[#94a3b8]">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: `hsl(${item.moodColor})` }}
                  />
                  <span>{item.mood}</span>
                </p>
              </div>
              <span className="relative z-10 font-mono text-[0.75rem] tabular-nums text-[#334155] dark:text-[#a6b1c4]">
                {item.time}
              </span>
            </button>
          )
        })}
      </div>

      <div className="relative [perspective:1200px]">
        <motion.div
          animate={{ y: 0, rotateX: 1.5 }}
          transition={SPRING_GENTLE}
          className="pointer-events-none absolute -inset-x-2.5 -bottom-2.5 top-2.5 hidden rounded-2xl border border-slate-200 bg-slate-50/95 dark:border-white/[0.07] dark:bg-[#0d111a] sm:block"
          style={{ transform: 'translateZ(-24px)' }}
          aria-hidden="true"
        />

        <div className="relative overflow-hidden rounded-2xl border border-slate-300/90 bg-white p-5 shadow-[0_14px_38px_-18px_rgba(15,23,42,0.12)] dark:border-white/[0.11] dark:bg-[#111622] dark:shadow-[0_24px_60px_-16px_rgba(0,0,0,0.65)] sm:p-7">
          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: 8, scale: 0.988 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.992 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/90 pb-4 dark:border-white/[0.08]">
                <div className="flex items-center gap-2.5">
                  <PresenceMark size={22} className="text-[#2563eb] dark:text-[#6ba8ea]" />
                  <span className="text-[0.875rem] font-medium text-[#0f172a] dark:text-[#eef2f7]">
                    {active.label}
                  </span>
                </div>
                <span className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[0.75rem] font-medium text-[#334155] dark:border-white/[0.09] dark:bg-[#161d2c] dark:text-[#cbd5e1]">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: `hsl(${active.moodColor})` }}
                  />
                  <span>Tone: {active.mood}</span>
                </span>
              </div>

              <div className="mt-5 space-y-5">
                <div className="flex justify-end">
                  <div className="max-w-[85%] rounded-xl rounded-br-sm border border-slate-200 bg-slate-100 px-4 py-3 text-[0.9375rem] leading-relaxed text-[#0f172a] dark:border-white/[0.08] dark:bg-[#182030] dark:text-[#eef2f7]">
                    {active.student}
                  </div>
                </div>

                <div className="flex gap-3">
                  <span className="mt-0.5 shrink-0 text-[#2563eb] dark:text-[#6ba8ea]">
                    <PresenceMark size={24} />
                  </span>
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowThinking((v) => !v)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300/80 bg-slate-50 px-2.5 py-1 text-[0.75rem] font-medium text-[#334155] transition-colors hover:border-slate-400 hover:text-[#0f172a] dark:border-white/[0.1] dark:bg-[#151c2b] dark:text-[#cbd5e1] dark:hover:text-white"
                      >
                        <Brain className="h-3.5 w-3.5 text-[#2563eb] dark:text-[#6ba8ea]" />
                        <span>Thinking</span>
                        {showThinking ? (
                          <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 opacity-70" />
                        )}
                      </button>
                      <AnimatePresence initial={false}>
                        {showThinking && (
                          <motion.div {...ACCORDION_MOTION} className="overflow-hidden">
                            <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[0.78rem] leading-relaxed text-[#334155] dark:border-white/[0.08] dark:bg-[#141b29] dark:text-[#b4bfd2]">
                              {active.thinking}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <p className="text-[0.9375rem] leading-[1.7] text-[#1e293b] dark:text-[#d6dfec]">
                      {active.ocita}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {active.options.map((opt) => (
                        <span
                          key={opt}
                          className="rounded-md border border-slate-300/90 bg-slate-50 px-3 py-1.5 text-[0.75rem] font-medium text-[#1e293b] dark:border-white/[0.1] dark:bg-[#151c2b] dark:text-[#cbd5e1]"
                        >
                          {opt}
                        </span>
                      ))}
                      {active.inviteGame && (
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-300/90 bg-slate-50 px-3 py-1.5 text-[0.75rem] font-medium text-[#1e293b] dark:border-white/[0.1] dark:bg-[#151c2b] dark:text-[#cbd5e1]">
                          <Gamepad2
                            className="h-3.5 w-3.5 text-[#2563eb] dark:text-[#6ba8ea]"
                            strokeWidth={1.6}
                          />
                          <span>Play chess</span>
                        </span>
                      )}
                      {active.inviteBreathing && (
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-300/90 bg-slate-50 px-3 py-1.5 text-[0.75rem] font-medium text-[#1e293b] dark:border-white/[0.1] dark:bg-[#151c2b] dark:text-[#cbd5e1]">
                          <Wind
                            className="h-3.5 w-3.5 text-[#2563eb] dark:text-[#6ba8ea]"
                            strokeWidth={1.6}
                          />
                          <span>Breathing reset</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-slate-200/90 pt-4 dark:border-white/[0.08]">
                <p className="text-[0.75rem] font-medium text-[#334155] dark:text-[#a6b1c4]">
                  Notice • Validate • One small step
                </p>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onOpenChat(active.starterDraft)}
                  className="group inline-flex h-8 items-center gap-1.5 rounded-md bg-[#0f172a] px-3 text-[0.75rem] font-medium text-white transition-opacity duration-150 hover:opacity-90 dark:bg-[#eef2f7] dark:text-[#0b0e14]"
                >
                  <span>Try this prompt</span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    strokeWidth={1.75}
                  />
                </motion.button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
