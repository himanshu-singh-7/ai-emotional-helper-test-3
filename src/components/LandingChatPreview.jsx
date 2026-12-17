import React from 'react'
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion'
import { ArrowUp, ArrowUpRight, Wind, SlidersHorizontal, Gamepad2 } from 'lucide-react'
import { PresenceMark } from '@/components/Brand.jsx'
import { EASE_OUT, SPRING_GENTLE, SPRING_SNAPPY, SPRING_TILT } from '@/lib/motion.ts'
import { cn } from '@/lib/utils'

const SAMPLE_THREADS = [
  {
    id: 'exams',
    label: 'Exam freeze',
    mood: 'Overwhelmed',
    moodColor: '256 38% 66%',
    time: '01:42',
    student: 'I have two midterms Friday and I have been staring at the same lecture slide for an hour.',
    ocita:
      'Staring at one slide for an hour is exhausting — your brain isn’t lazy, it’s hitting overload. We don’t have to fix Friday tonight. Want to shrink the next 15 minutes to one small thing, or step away for a 1-minute breath first?',
    options: ['Pick one 15-min step', 'Just let me vent first'],
    inviteBreathing: true,
    starterDraft: 'Exams are piling up and I’m frozen',
  },
  {
    id: 'compare',
    label: 'Comparison',
    mood: 'Low',
    moodColor: '214 36% 62%',
    time: '23:18',
    student: 'Everyone in my lab group already has internships lined up and I feel miles behind.',
    ocita:
      'Watching everyone else’s highlight reel while you’re still figuring out your footing stings. That comparison loop gets loud fast at night. Which part feels heaviest right now — the timeline, or feeling like you’re doing it alone?',
    options: ['The timeline pressure', 'Feeling behind socially'],
    inviteBreathing: false,
    starterDraft: 'Everyone else seems ahead of me',
  },
  {
    id: 'sleep',
    label: '2am insomnia',
    mood: 'Anxious',
    moodColor: '36 62% 60%',
    time: '02:14',
    student: 'I am exhausted but my brain keeps replaying every awkward thing I said today.',
    ocita:
      'Replaying conversations at 2am usually means your nervous system is still on high alert even though your body is done. Would a quiet 4-7-8 breathing reset help right now, or a short game of chess to give your mind somewhere calm to land?',
    options: ['Try 4-7-8 breathing', 'Play a quiet game'],
    inviteGame: 'chess',
    inviteBreathing: true,
    starterDraft: 'I can’t switch my brain off tonight',
  },
  {
    id: 'family',
    label: 'Family pressure',
    mood: 'Steady',
    moodColor: '212 72% 56%',
    time: '21:50',
    student: 'My parents keep asking about grades and I don’t know how to tell them I’m struggling.',
    ocita:
      'Carrying their expectations alongside your own workload is heavy. You don’t have to draft that whole conversation tonight. Do you want to practice one honest sentence together, or just talk through what’s going on first?',
    options: ['Draft one honest line', 'Talk it through first'],
    inviteBreathing: false,
    starterDraft: 'Family expectations feel really heavy right now',
  },
]

export function HeroAppPreview({ onOpenChat, reduceMotion = false }) {
  const thread = SAMPLE_THREADS[0]
  const containerRef = React.useRef(null)
  const osReduce = useReducedMotion()
  const disabled = reduceMotion || osReduce

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'center center'],
  })

  const scrollRx = useTransform(scrollYProgress, [0, 1], [8, 0])
  const scrollScale = useTransform(scrollYProgress, [0, 1], [0.97, 1])

  const pointerRx = useMotionValue(0)
  const pointerRy = useMotionValue(0)
  const smoothRx = useSpring(pointerRx, SPRING_TILT)
  const smoothRy = useSpring(pointerRy, SPRING_TILT)
  const combinedRx = useTransform([scrollRx, smoothRx], ([s, p]) => s + p)

  const handleMove = (e) => {
    if (disabled) return
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    pointerRx.set(Math.max(-4, Math.min(4, -ny * 6)))
    pointerRy.set(Math.max(-5, Math.min(5, nx * 7)))
  }

  const reset = () => {
    pointerRx.set(0)
    pointerRy.set(0)
  }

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
                rotateX: combinedRx,
                rotateY: smoothRy,
                scale: scrollScale,
                transformStyle: 'preserve-3d',
              }
        }
        className="overflow-hidden rounded-2xl border border-[hsl(var(--ink))]/[0.11] bg-white shadow-[0_28px_70px_-20px_rgba(15,23,42,0.16)] will-change-transform dark:border-white/[0.11] dark:bg-[#101520] dark:shadow-[0_32px_80px_-20px_rgba(0,0,0,0.75)]"
      >
        {/* Window chrome */}
        <div className="flex h-12 items-center justify-between border-b border-[hsl(var(--ink))]/[0.08] bg-[#f8fafc] px-4 dark:border-white/[0.08] dark:bg-[#0d111a]">
          <div className="flex items-center gap-2.5">
            <PresenceMark
              size={20}
              className="text-[#2563eb] dark:text-[#6ba8ea]"
              alive={!disabled}
            />
            <span className="text-[0.8125rem] font-medium text-[#151c28] dark:text-[#eef2f7]">
              Ocita
            </span>
            <span className="hidden text-[0.75rem] text-[#94a3b8] dark:text-[#7c879b] sm:inline">
              ·
            </span>
            <span className="hidden text-[0.75rem] text-[#526075] dark:text-[#98a3b8] sm:inline">
              {thread.label}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[hsl(var(--ink))]/[0.09] bg-white px-2.5 py-1 text-[0.75rem] text-[#475569] dark:border-white/[0.08] dark:bg-[#151c2b] dark:text-[#b4bfd2]">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: `hsl(${thread.moodColor})` }}
              />
              <span>{thread.mood}</span>
            </span>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => onOpenChat(thread.starterDraft)}
              className="inline-flex h-7 items-center gap-1 rounded-md bg-[#2563eb] px-2.5 text-[0.75rem] font-medium text-white transition-opacity duration-150 hover:opacity-90 dark:bg-[#6ba8ea] dark:text-[#08101c]"
            >
              <span>Try live</span>
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </motion.button>
          </div>
        </div>

        {/* App body: sidebar + chat */}
        <div className="grid md:grid-cols-[220px_1fr]">
          <aside className="hidden border-r border-[hsl(var(--ink))]/[0.08] bg-[#f8fafc] p-3 dark:border-white/[0.08] dark:bg-[#0c1018] md:flex md:flex-col">
            <p className="px-2 pb-2 text-[0.75rem] font-medium text-[#64748b] dark:text-[#7c879b]">
              Tonight
            </p>
            <div className="space-y-1">
              {SAMPLE_THREADS.slice(0, 3).map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenChat(item.starterDraft)}
                  className={cn(
                    'flex w-full flex-col rounded-md px-2.5 py-2 text-left transition-colors duration-150',
                    idx === 0
                      ? 'bg-[hsl(var(--ink))]/[0.07] text-[#151c28] dark:bg-white/[0.07] dark:text-[#eef2f7]'
                      : 'text-[#526075] hover:bg-[hsl(var(--ink))]/[0.04] hover:text-[#151c28] dark:text-[#98a3b8] dark:hover:bg-white/[0.04] dark:hover:text-[#eef2f7]'
                  )}
                >
                  <span className="truncate text-[0.8125rem] font-medium">{item.label}</span>
                  <span className="mt-0.5 font-mono text-[0.75rem] tabular-nums text-[#64748b] dark:text-[#6d788c]">
                    {item.time}
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-auto space-y-1.5 border-t border-[hsl(var(--ink))]/[0.08] pt-3 dark:border-white/[0.08]">
              <div className="flex items-center gap-2 px-2 py-1 text-[0.75rem] text-[#526075] dark:text-[#98a3b8]">
                <SlidersHorizontal
                  className="h-3.5 w-3.5 text-[#64748b] dark:text-[#7c879b]"
                  strokeWidth={1.5}
                />
                <span>Slow pacing · Brief</span>
              </div>
            </div>
          </aside>

          <div className="flex flex-col justify-between bg-white p-4 dark:bg-[#101520] sm:p-6">
            <div className="space-y-5">
              {/* Student message */}
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.16, ease: EASE_OUT }}
                className="flex justify-end"
              >
                <div className="max-w-[85%] rounded-xl rounded-br-sm border border-[hsl(var(--ink))]/[0.08] bg-[#f1f5f9] px-4 py-2.5 text-[0.875rem] leading-relaxed text-[#151c28] dark:border-white/[0.08] dark:bg-[#182030] dark:text-[#eef2f7]">
                  {thread.student}
                </div>
              </motion.div>

              {/* Ocita reply */}
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.3, ease: EASE_OUT }}
                className="flex gap-3"
              >
                <span className="mt-0.5 shrink-0 text-[#2563eb] dark:text-[#6ba8ea]">
                  <PresenceMark size={24} animateOnMount />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center gap-2">
                    <span className="text-[0.8125rem] font-medium text-[#151c28] dark:text-[#eef2f7]">
                      Ocita
                    </span>
                    <span className="font-mono text-[0.75rem] tabular-nums text-[#64748b] dark:text-[#6d788c]">
                      {thread.time}
                    </span>
                  </div>
                  <p className="text-[0.875rem] leading-[1.68] text-[#283244] dark:text-[#d6dfec]">
                    {thread.ocita}
                  </p>
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.42, ease: EASE_OUT }}
                    className="mt-3 flex flex-wrap gap-2"
                  >
                    {thread.options.map((opt) => (
                      <motion.button
                        key={opt}
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => onOpenChat(opt)}
                        className="rounded-md border border-[hsl(var(--ink))]/[0.1] bg-[#f8fafc] px-3 py-1.5 text-[0.75rem] text-[#334155] transition-colors duration-150 hover:border-[hsl(var(--ink))]/[0.24] hover:text-[#151c28] dark:border-white/[0.1] dark:bg-[#151c2b] dark:text-[#d6dfec] dark:hover:border-white/25 dark:hover:text-white"
                      >
                        {opt}
                      </motion.button>
                    ))}
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => onOpenChat('Can we do a 1-minute breathing reset?')}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#2563eb]/25 bg-[#2563eb]/[0.08] px-3 py-1.5 text-[0.75rem] font-medium text-[#151c28] transition-colors duration-150 hover:bg-[#2563eb]/15 dark:border-[#6ba8ea]/30 dark:bg-[#6ba8ea]/10 dark:text-[#eef2f7] dark:hover:bg-[#6ba8ea]/20"
                    >
                      <Wind
                        className="h-3.5 w-3.5 text-[#2563eb] dark:text-[#6ba8ea]"
                        strokeWidth={1.5}
                      />
                      <span>1-min breathing pause</span>
                    </motion.button>
                  </motion.div>
                </div>
              </motion.div>
            </div>

            {/* Interactive composer bar */}
            <div className="mt-6 flex items-center justify-between gap-3 rounded-lg border border-[hsl(var(--ink))]/[0.1] bg-[#f8fafc] px-3 py-2 dark:border-white/[0.1] dark:bg-[#0c1018]">
              <button
                type="button"
                onClick={() => onOpenChat('')}
                className="flex-1 text-left text-[0.8125rem] text-[#64748b] transition-colors duration-150 hover:text-[#151c28] dark:text-[#7c879b] dark:hover:text-[#b4bfd2]"
              >
                Write what is on your mind…
              </button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => onOpenChat(thread.starterDraft)}
                aria-label="Open composer in Ocita"
                className="flex h-7 w-7 items-center justify-center rounded-md bg-[#2563eb] text-white dark:bg-[#6ba8ea] dark:text-[#08101c]"
              >
                <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.75} />
              </motion.button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export function InteractiveChatShowcase({ onOpenChat }) {
  const [activeId, setActiveId] = React.useState(SAMPLE_THREADS[0].id)
  const active = SAMPLE_THREADS.find((t) => t.id === activeId) || SAMPLE_THREADS[0]

  return (
    <div className="grid gap-8 lg:grid-cols-[280px_1fr] lg:items-start">
      <div className="flex flex-row gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
        {SAMPLE_THREADS.map((item) => {
          const isSelected = item.id === activeId
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveId(item.id)}
              className={cn(
                'relative flex shrink-0 items-center justify-between gap-3 rounded-lg border px-3.5 py-3 text-left transition-colors duration-150 lg:w-full',
                isSelected
                  ? 'border-[#2563eb]/40 text-[#151c28] dark:border-[#6ba8ea]/40 dark:text-[#eef2f7]'
                  : 'border-[hsl(var(--ink))]/[0.08] bg-[#f8fafc] text-[#526075] hover:border-[hsl(var(--ink))]/20 hover:text-[#151c28] dark:border-white/[0.08] dark:bg-[#0e121b] dark:text-[#98a3b8] dark:hover:border-white/20 dark:hover:text-[#eef2f7]'
              )}
            >
              {isSelected && (
                <motion.span
                  layoutId="showcase-active-tab"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-lg bg-white shadow-soft dark:bg-[#131926] dark:shadow-none"
                  aria-hidden="true"
                />
              )}
              <div className="relative z-10">
                <p className="text-[0.875rem] font-medium">{item.label}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[0.75rem] text-[#64748b] dark:text-[#7c879b]">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: `hsl(${item.moodColor})` }}
                  />
                  <span>{item.mood}</span>
                </p>
              </div>
              <span className="relative z-10 font-mono text-[0.75rem] tabular-nums text-[#64748b] dark:text-[#6d788c]">
                {item.time}
              </span>
            </button>
          )
        })}
      </div>

      {/* 3D depth card stack */}
      <div className="relative [perspective:1200px]">
        <motion.div
          animate={{ y: 0, rotateX: 1.5 }}
          transition={SPRING_GENTLE}
          className="pointer-events-none absolute -inset-x-3 -bottom-3 top-3 hidden rounded-2xl border border-[hsl(var(--ink))]/[0.06] bg-[#f8fafc] dark:border-white/[0.05] dark:bg-[#0d111a] sm:block"
          style={{ transform: 'translateZ(-24px)' }}
          aria-hidden="true"
        />

        <div className="relative overflow-hidden rounded-2xl border border-[hsl(var(--ink))]/[0.1] bg-white p-5 shadow-[0_24px_60px_-16px_rgba(15,23,42,0.12)] dark:border-white/[0.1] dark:bg-[#111622] dark:shadow-[0_24px_60px_-16px_rgba(0,0,0,0.65)] sm:p-7">
          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: 8, scale: 0.988, filter: 'blur(2px)' }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -6, scale: 0.992, filter: 'blur(2px)' }}
              transition={{ duration: 0.24, ease: EASE_OUT }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[hsl(var(--ink))]/[0.08] pb-4 dark:border-white/[0.08]">
                <div className="flex items-center gap-2.5">
                  <PresenceMark size={22} className="text-[#2563eb] dark:text-[#6ba8ea]" />
                  <span className="text-[0.875rem] font-medium text-[#151c28] dark:text-[#eef2f7]">
                    {active.label}
                  </span>
                </div>
                <span className="inline-flex items-center gap-2 rounded-md border border-[hsl(var(--ink))]/[0.08] bg-[#f8fafc] px-2.5 py-1 text-[0.75rem] text-[#475569] dark:border-white/[0.08] dark:bg-[#161d2c] dark:text-[#b4bfd2]">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: `hsl(${active.moodColor})` }}
                  />
                  <span>Tone: {active.mood}</span>
                </span>
              </div>

              <div className="mt-5 space-y-5">
                <div className="flex justify-end">
                  <div className="max-w-[85%] rounded-xl rounded-br-sm border border-[hsl(var(--ink))]/[0.08] bg-[#f1f5f9] px-4 py-3 text-[0.9375rem] leading-relaxed text-[#151c28] dark:border-white/[0.08] dark:bg-[#182030] dark:text-[#eef2f7]">
                    {active.student}
                  </div>
                </div>

                <div className="flex gap-3">
                  <span className="mt-0.5 shrink-0 text-[#2563eb] dark:text-[#6ba8ea]">
                    <PresenceMark size={24} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[0.9375rem] leading-[1.72] text-[#283244] dark:text-[#d6dfec]">
                      {active.ocita}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {active.options.map((opt) => (
                        <span
                          key={opt}
                          className="rounded-md border border-[hsl(var(--ink))]/[0.1] bg-[#f8fafc] px-3 py-1.5 text-[0.75rem] text-[#334155] dark:border-white/[0.1] dark:bg-[#151c2b] dark:text-[#c2cde0]"
                        >
                          {opt}
                        </span>
                      ))}
                      {active.inviteGame && (
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#2563eb]/25 bg-[#2563eb]/[0.08] px-3 py-1.5 text-[0.75rem] text-[#151c28] dark:border-[#6ba8ea]/30 dark:bg-[#6ba8ea]/10 dark:text-[#eef2f7]">
                          <Gamepad2
                            className="h-3.5 w-3.5 text-[#2563eb] dark:text-[#6ba8ea]"
                            strokeWidth={1.5}
                          />
                          <span>Play Chess</span>
                        </span>
                      )}
                      {active.inviteBreathing && (
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-[hsl(var(--ink))]/[0.1] bg-[#f8fafc] px-3 py-1.5 text-[0.75rem] text-[#334155] dark:border-white/[0.1] dark:bg-[#151c2b] dark:text-[#d6dfec]">
                          <Wind
                            className="h-3.5 w-3.5 text-[#2563eb] dark:text-[#6ba8ea]"
                            strokeWidth={1.5}
                          />
                          <span>Breathing reset</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[hsl(var(--ink))]/[0.08] pt-4 dark:border-white/[0.08]">
                <p className="text-[0.75rem] text-[#64748b] dark:text-[#8490a6]">
                  Notice · Normalise · One small invitation
                </p>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onOpenChat(active.starterDraft)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#151c28] px-3 text-[0.75rem] font-medium text-white transition-opacity duration-150 hover:opacity-90 dark:bg-[#eef2f7] dark:text-[#0b0e14]"
                >
                  <span>Try this prompt</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </motion.button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
