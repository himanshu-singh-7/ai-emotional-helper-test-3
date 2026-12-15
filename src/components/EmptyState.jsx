import React from 'react'
import { motion } from 'framer-motion'
import { ArrowUpRight, Lock, LogIn } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore.ts'
import { dayPart } from '@/lib/time.ts'
import { MoodCheckIn } from '@/components/MoodCheckIn.jsx'
import { EASE_OUT } from '@/lib/motion.ts'

const COPY = {
  'late night': {
    lead: 'It’s late',
    line: 'You don’t have to carry this alone.',
  },
  morning: {
    lead: 'Morning',
    line: 'Let’s start gently.',
  },
  afternoon: {
    lead: 'Afternoon',
    line: 'What’s taking up space?',
  },
  evening: {
    lead: 'Evening',
    line: 'Put it down here for a while.',
  },
}

const STARTERS = [
  'Exams are piling up and I’m frozen',
  'Everyone else seems ahead of me',
  'I can’t switch my brain off tonight',
  'Something small went right today',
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
    <div className="flex min-h-[calc(100dvh-16rem)] flex-col justify-center py-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: EASE_OUT }}
      >
        <h2 className="max-w-[22ch] text-balance font-serif text-[2.25rem] font-normal leading-[1.08] tracking-[-0.02em] text-ink sm:text-[3rem]">
          {knownName ? `${copy.lead}, ${knownName}.` : `${copy.lead}.`}{' '}
          <span className="text-soft">{copy.line}</span>
        </h2>
        <p className="mt-3 max-w-[46ch] text-[0.9375rem] leading-relaxed text-soft">
          Talk how you actually feel — stressed, angry, stuck, or quiet. Ocita follows your pace and
          only asks what helps.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        className="mt-8"
      >
        <p className="mb-2.5 text-[0.75rem] font-medium text-muted-ink">
          Start with a prompt
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {STARTERS.map((starter, idx) => (
            <motion.button
              key={starter}
              type="button"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.06 + idx * 0.045, ease: EASE_OUT }}
              whileTap={{ scale: 0.985 }}
              onClick={() => pick(starter)}
              className="group flex items-center justify-between gap-3 rounded-lg border border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--card))] px-3.5 py-2.5 text-left text-[0.8125rem] text-soft transition-colors duration-150 hover:border-[hsl(var(--ink))]/20 hover:bg-[hsl(var(--surface-2))] hover:text-ink"
            >
              <span className="leading-snug">{starter}</span>
              <ArrowUpRight
                className="h-4 w-4 shrink-0 text-muted-ink transition-colors duration-150 group-hover:text-ink"
                strokeWidth={1.5}
              />
            </motion.button>
          ))}
        </div>
      </motion.div>

      <div className="mt-7 border-t border-[hsl(var(--ink))]/[0.08] pt-5">
        <MoodCheckIn />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-[0.75rem] text-muted-ink">
        <span className="inline-flex items-center gap-2">
          <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
          {user
            ? `Signed in as ${user.name} · Cross-chat memory enabled`
            : 'Private guest session on this browser'}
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
