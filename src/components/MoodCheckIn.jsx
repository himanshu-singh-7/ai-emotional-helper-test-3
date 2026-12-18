import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useAppStore } from '@/store/useAppStore.ts'
import { MOODS } from '@/hooks/useEmotionTheme.ts'
import { MoodIcon } from '@/components/MoodIcon.jsx'
import { EASE_OUT, SPRING_SNAPPY } from '@/lib/motion.ts'
import { cn } from '@/lib/utils'

export function MoodCheckIn({ variant = 'full' }) {
  const session = useAppStore((s) => s.sessions.find((x) => x.id === s.activeId))
  const setMood = useAppStore((s) => s.setMood)

  if (!session) return null
  const current = session.mood

  return (
    <div className={cn(variant === 'compact' && 'w-[19rem]')}>
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-[0.8125rem] font-medium text-ink">
          {current ? 'Current tone' : 'How heavy is it right now'}
        </p>
        <span className="text-[0.75rem] text-muted-ink">Optional</span>
      </div>

      <div
        className="mt-1.5 flex flex-wrap gap-1.5 sm:mt-2"
        role="group"
        aria-label="Choose how you feel"
      >
        {MOODS.map((mood) => {
          const selected = current === mood.value
          return (
            <motion.button
              key={mood.value}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setMood(selected ? null : mood.value)}
              aria-pressed={selected}
              className={cn(
                'relative inline-flex h-[26px] items-center gap-1 rounded-full border px-2 text-[0.72rem] transition-colors duration-150 sm:h-7 sm:gap-1.5 sm:px-2.5 sm:text-[0.75rem]',
                selected
                  ? 'border-[hsl(var(--accent))]/55 text-ink'
                  : 'border-transparent bg-[hsl(var(--ink))]/[0.05] text-soft hover:bg-[hsl(var(--ink))]/[0.09] hover:text-ink'
              )}
            >
              {selected && (
                <motion.span
                  layoutId="mood-selected-bg"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-full bg-[hsl(var(--accent))]/[0.14]"
                  aria-hidden="true"
                />
              )}
              <MoodIcon
                name={mood.icon}
                className={cn(
                  'relative z-10 h-3.5 w-3.5 shrink-0',
                  selected ? 'text-[hsl(var(--accent))]' : 'text-soft'
                )}
              />
              <span className="relative z-10">{mood.label}</span>
            </motion.button>
          )
        })}
      </div>

      <AnimatePresence>
        {current && (
          <motion.p
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className="mt-2 text-[0.75rem] text-soft"
          >
            Noted, replies and pacing will stay at that level.
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}

export default MoodCheckIn
