import React from 'react'
import { Moon, Sun } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore.ts'
import { cn } from '@/lib/utils'

export function ThemeToggle({ className, showLabels = true }) {
  const theme = useAppStore((s) => s.prefs.theme)
  const setPreferences = useAppStore((s) => s.setPreferences)
  const isNight = theme === 'night'

  return (
    <div
      role="group"
      aria-label="Theme mode"
      className={cn(
        'inline-flex h-9 items-center rounded-lg border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--surface-2))] p-0.5',
        className
      )}
    >
      <button
        type="button"
        onClick={() => setPreferences({ theme: 'paper' })}
        aria-pressed={!isNight}
        aria-label="Morning white theme"
        title="Morning (white)"
        className={cn(
          'inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[0.75rem] font-medium transition-colors duration-150',
          !isNight
            ? 'bg-[hsl(var(--card))] text-ink shadow-soft'
            : 'text-soft hover:text-ink'
        )}
      >
        <Sun className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
        {showLabels && <span className="hidden sm:inline">Morning</span>}
      </button>
      <button
        type="button"
        onClick={() => setPreferences({ theme: 'night' })}
        aria-pressed={isNight}
        aria-label="Night black theme"
        title="Night (black)"
        className={cn(
          'inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[0.75rem] font-medium transition-colors duration-150',
          isNight
            ? 'bg-[hsl(var(--card))] text-ink shadow-soft'
            : 'text-soft hover:text-ink'
        )}
      >
        <Moon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
        {showLabels && <span className="hidden sm:inline">Night</span>}
      </button>
    </div>
  )
}

export default ThemeToggle
