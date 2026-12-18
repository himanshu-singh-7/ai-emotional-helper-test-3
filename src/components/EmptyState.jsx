import React from 'react'
import { motion } from 'framer-motion'
import { ArrowUpRight, Clapperboard, Compass, Lock, LogIn, Moon, Presentation } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore.ts'
import { dayPart } from '@/lib/time.ts'
import { MoodCheckIn } from '@/components/MoodCheckIn.jsx'
import { PresenceMark } from '@/components/Brand.jsx'
import { EASE_OUT } from '@/lib/motion.ts'

const COPY = {
  'late night': {
    lead: 'It’s late',
    line: 'What’s keeping you up?',
  },
  morning: {
    lead: 'Morning',
    line: 'Where do you want to start?',
  },
  afternoon: {
    lead: 'Afternoon',
    line: 'What’s on your plate right now?',
  },
  evening: {
    lead: 'Evening',
    line: 'Set down what’s heavy, or start a study block.',
  },
}

const STARTERS = [
  {
    category: 'Talk it out',
    prompt: 'Exams are piling up and I am frozen',
    icon: Compass,
  },
  {
    category: 'Late night',
    prompt: 'I cannot switch my brain off tonight',
    icon: Moon,
  },
  {
    category: 'Video Studio',
    prompt: 'Make a programmatic video explaining binary search',
    icon: Clapperboard,
  },
  {
    category: 'Smart Slides',
    prompt: 'Make a slide presentation on cellular respiration',
    icon: Presentation,
  },
]

export function EmptyState() {
  const setDraft = useAppStore((s) => s.setDraft)
  const user = useAppStore((s) => s.user)
  const memories = useAppStore((s) => s.memories)
  const setAuthOpen = useAppStore((s) => s.setAuthOpen)
  const [copy] = React.useState(() => COPY[dayPart()])

  const knownName =
    user?.name?.split(' ')[0] ||
    memories.find((m) => m.key === 'preferred_name')?.value?.split(' ')[0] ||
    ''

  const pick = (text) => {
    setDraft(text)
    requestAnimationFrame(() => {
      const el = document.getElementById('ocita-composer')
      el?.focus()
      el?.setSelectionRange(text.length, text.length)
    })
  }

  return (
    <div className="flex flex-col py-0.5 sm:min-h-[calc(100dvh-17rem)] sm:justify-center sm:py-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: EASE_OUT }}
      >
        <div className="mb-2 text-[hsl(var(--accent))] sm:mb-4">
          <PresenceMark size={26} animateOnMount />
        </div>
        <h2 className="max-w-[24ch] text-balance font-serif text-[1.5rem] font-normal leading-[1.14] tracking-[-0.02em] text-ink sm:text-[2.5rem]">
          {knownName ? `${copy.lead}, ${knownName}.` : `${copy.lead}.`} {copy.line}
        </h2>
        <p className="mt-1.5 max-w-[48ch] text-[0.8125rem] leading-snug text-soft sm:mt-2 sm:text-[0.9375rem] sm:leading-relaxed">
          Talk through whatever is on your mind, or drop class notes to build an explainer video, smart slide deck, or practice quiz.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.08, ease: EASE_OUT }}
        className="mt-3.5 sm:mt-7"
      >
        <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
          {STARTERS.map((starter, idx) => {
            const Icon = starter.icon
            return (
              <motion.button
                key={starter.prompt}
                type="button"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: 0.06 + idx * 0.045, ease: EASE_OUT }}
                whileTap={{ scale: 0.985 }}
                onClick={() => pick(starter.prompt)}
                className="group flex items-start justify-between gap-1.5 rounded-xl border border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--card))]/80 px-2.5 py-2 text-left transition-colors duration-150 hover:border-[hsl(var(--ink))]/22 hover:bg-[hsl(var(--surface-2))] sm:gap-2.5 sm:px-3.5 sm:py-3"
              >
                <div className="min-w-0 flex-1">
                  <span className="inline-flex items-center gap-1 text-[0.7rem] font-medium text-[hsl(var(--accent))] sm:gap-1.5 sm:text-[0.75rem]">
                    <Icon className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" strokeWidth={1.65} />
                    <span className="truncate">{starter.category}</span>
                  </span>
                  <p className="mt-1 line-clamp-2 text-[0.75rem] leading-snug text-ink/90 transition-colors group-hover:text-ink sm:line-clamp-none sm:text-[0.8125rem]">
                    {starter.prompt}
                  </p>
                </div>
                <ArrowUpRight
                  className="mt-0.5 hidden h-3.5 w-3.5 shrink-0 text-muted-ink transition-[transform,color] duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink sm:block"
                  strokeWidth={1.6}
                />
              </motion.button>
            )
          })}
        </div>
      </motion.div>

      <div className="mt-3.5 border-t border-[hsl(var(--ink))]/[0.08] pt-3 sm:mt-6 sm:pt-4">
        <MoodCheckIn />
      </div>

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 text-[0.75rem] text-soft sm:mt-5">
        <span className="inline-flex items-center gap-2">
          <Lock className="h-3.5 w-3.5 shrink-0 text-muted-ink" strokeWidth={1.5} />
          {user ? (
            <span>Signed in as {user.name} · Memory active across chats</span>
          ) : (
            <span>Private guest session on this browser</span>
          )}
        </span>
        {!user && (
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] px-2.5 text-[0.75rem] font-medium text-ink transition-colors duration-150 hover:border-[hsl(var(--ink))]/20"
          >
            <LogIn className="h-3.5 w-3.5 text-[hsl(var(--accent))]" strokeWidth={1.5} />
            <span>Log in to sync</span>
          </button>
        )}
      </div>
    </div>
  )
}

export default EmptyState
