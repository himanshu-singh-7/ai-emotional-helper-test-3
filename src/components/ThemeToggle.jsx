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
        'inline-flex h-9 items-center rounded-lg border border-slate-300/80 bg-slate-200/70 p-0.5 dark:border-white/[0.1] dark:bg-[hsl(var(--surface-2))]',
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
            ? 'border border-slate-400/70 bg-white text-[#0f172a] shadow-sm ring-1 ring-[#2563eb]/20'
            : 'border border-transparent text-soft hover:text-ink'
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
            ? 'border border-white/[0.12] bg-[hsl(var(--card))] text-ink shadow-soft'
            : 'border border-transparent text-soft hover:text-ink'
        )}
      >
        <Moon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
        {showLabels && <span className="hidden sm:inline">Night</span>}
      </button>
    </div>
  )
}

export default ThemeToggle
