import React from 'react'
import { motion } from 'framer-motion'
import { ArrowUpRight, Lock, LogIn } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore.ts'
import { dayPart } from '@/lib/time.ts'
import { PresenceMark } from '@/components/Brand.jsx'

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
    <div className="flex min-h-[calc(100dvh-16rem)] flex-col justify-center py-10">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-[hsl(var(--ink))]/10 bg-[hsl(var(--card))]/50 px-3 py-1 text-[0.7rem] text-soft">
          <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--accent))] breathe" />
          Ocita is here
        </span>

        <h2 className="max-w-[24ch] text-balance font-serif text-[2.35rem] leading-[1.06] tracking-tight text-ink sm:text-5xl">
          {knownName ? `${copy.lead}, ${knownName}.` : `${copy.lead}.`}{' '}
          <span className="italic text-[hsl(var(--accent))]">{copy.line}</span>
        </h2>
        <p className="mt-4 max-w-[44ch] text-[0.92rem] leading-relaxed text-soft">
          Talk how you actually feel—stressed, angry, stuck, or quiet. Ocita picks up your pace and
          only asks what helps.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.18 }}
        className="mt-8"
      >
        <p className="mb-2.5 text-[0.7rem] text-soft/80">Or start with one of these</p>
        <div className="flex flex-wrap gap-2">
          {STARTERS.map((starter) => (
            <button
              key={starter}
              type="button"
              onClick={() => pick(starter)}
              className="group inline-flex items-center gap-1.5 rounded-full border border-[hsl(var(--ink))]/10 bg-[hsl(var(--card))]/40 px-3.5 py-2 text-left text-[0.8rem] text-soft transition-all duration-200 hover:border-[hsl(var(--accent))]/35 hover:bg-[hsl(var(--card))]/80 hover:text-ink"
            >
              {starter}
              <ArrowUpRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-70" />
            </button>
          ))}
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.32 }}
        className="mt-9 flex flex-wrap items-center gap-3 text-[0.7rem] text-soft/70"
      >
        <span className="inline-flex items-center gap-1.5">
          <Lock className="h-3 w-3" />
          {user
            ? `Signed in as ${user.name} · Ocita remembers you across chats.`
            : 'Private space. Sign in to sync & remember across chats.'}
        </span>
        {!user && (
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            className="inline-flex items-center gap-1 rounded-full border border-[hsl(var(--accent))]/30 bg-[hsl(var(--accent))]/[0.08] px-2.5 py-1 text-[0.68rem] font-medium text-ink transition-colors hover:bg-[hsl(var(--accent))]/[0.16]"
          >
            <LogIn className="h-3 w-3 text-[hsl(var(--accent))]" /> Log in
          </button>
        )}
        <span className="ml-auto hidden items-center gap-1.5 sm:flex">
          <PresenceMark size={16} className="text-[hsl(var(--accent))]/60" />
          Not a therapist. A friend-like companion.
        </span>
      </motion.div>
    </div>
  )
}

export default EmptyState
