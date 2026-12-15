import React from 'react'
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
        <p className="text-[0.8125rem] font-medium text-ink">
          {current ? 'Current tone' : 'How heavy is it right now'}
        </p>
        <span className="text-[0.75rem] text-muted-ink">Optional</span>
      </div>

      <div
        className="mt-2.5 flex flex-wrap gap-1.5"
        role="group"
        aria-label="Choose how you feel"
      >
        {MOODS.map((mood) => {
          const selected = current === mood.value
          return (
            <button
              key={mood.value}
              type="button"
              onClick={() => setMood(selected ? null : mood.value)}
              aria-pressed={selected}
              className={cn(
                'inline-flex h-8 items-center gap-2 rounded-md border px-2.5 text-[0.8125rem] transition-colors duration-150',
                selected
                  ? 'border-[hsl(var(--accent))]/50 bg-[hsl(var(--accent))]/[0.12] text-ink'
                  : 'border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--card))] text-soft hover:border-[hsl(var(--ink))]/20 hover:text-ink'
              )}
            >
              <MoodIcon
                name={mood.icon}
                className={cn(
                  'h-3.5 w-3.5 shrink-0',
                  selected ? 'text-[hsl(var(--accent))]' : 'text-muted-ink'
                )}
              />
              <span>{mood.label}</span>
            </button>
          )
        })}
      </div>

      {current && (
        <p className="mt-2 text-[0.75rem] text-soft">
          Noted — replies and pacing will stay at that level
        </p>
      )}
    </div>
  )
}

export default MoodCheckIn
