import React from 'react'
import { motion } from 'framer-motion'
import { useAppStore } from '@/store/useAppStore.ts'
import { MOODS } from '@/hooks/useEmotionTheme.ts'
import { MoodIcon } from '@/components/MoodIcon.jsx'
import { cn } from '@/lib/utils'

export function MoodCheckIn({ variant = 'full' }) {
  const session = useAppStore((s) => s.sessions.find((x) => x.id === s.activeId))
  const setMood = useAppStore((s) => s.setMood)

  if (!session) return null
  const current = session.mood

  return (
    <div className={cn(variant === 'compact' && 'w-[19rem]')}>
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-sm font-medium text-ink">
          {current ? 'You said it feels' : 'How heavy is it right now?'}
        </p>
        <span className="text-2xs text-soft">optional</span>
      </div>
      {variant === 'full' && (
        <p className="mt-1 text-sm text-soft">
          No right answer. This only shifts the light in the room.
        </p>
      )}

      <div
        className={cn(
          'mt-3 flex flex-wrap gap-1.5',
          variant === 'full' && 'mt-4 gap-2'
        )}
        role="group"
        aria-label="Choose how you feel"
      >
        {MOODS.map((mood, index) => {
          const selected = current === mood.value
          return (
            <motion.button
              key={mood.value}
              type="button"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.03, duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => setMood(selected ? null : mood.value)}
              aria-pressed={selected}
              className={cn(
                'group inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[0.8rem] transition-all duration-200',
                selected
                  ? 'border-[hsl(var(--accent))]/50 bg-[hsl(var(--accent))]/[0.14] text-ink'
                  : 'border-[hsl(var(--ink))]/10 bg-[hsl(var(--card))]/40 text-soft hover:border-[hsl(var(--ink))]/[0.22] hover:text-ink'
              )}
            >
              <MoodIcon
                name={mood.icon}
                className={cn(
                  'h-3.5 w-3.5 transition-transform duration-300',
                  selected
                    ? 'text-[hsl(var(--accent))]'
                    : 'text-soft group-hover:scale-110'
                )}
              />
              <span>{mood.label}</span>
            </motion.button>
          )
        })}
      </div>

      {current && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mt-3 text-sm text-soft"
        >
          Noted. I’ll move at that pace.
        </motion.p>
      )}
    </div>
  )
}

export default MoodCheckIn
