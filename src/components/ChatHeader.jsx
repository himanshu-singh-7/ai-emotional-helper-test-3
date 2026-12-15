import React from 'react'
import {
  Menu,
  Maximize2,
  Minimize2,
  Moon,
  Sun,
  MoreHorizontal,
  Download,
  SlidersHorizontal,
  LifeBuoy,
  Wind,
} from 'lucide-react'
import { useAppStore } from '@/store/useAppStore.ts'
import { moodConfig } from '@/hooks/useEmotionTheme.ts'
import { downloadSession } from '@/components/Sidebar.jsx'

export function ChatHeader() {
  const session = useAppStore((s) => s.sessions.find((x) => x.id === s.activeId))
  const prefs = useAppStore((s) => s.prefs)
  const isFocusMode = useAppStore((s) => s.isFocusMode)
  const setSidebarOpen = useAppStore((s) => s.setSidebarOpen)
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen)
  const setBreathing = useAppStore((s) => s.setBreathing)
  const toggleFocusMode = useAppStore((s) => s.toggleFocusMode)
  const setPreferences = useAppStore((s) => s.setPreferences)
  const [moreOpen, setMoreOpen] = React.useState(false)

  const mood = moodConfig(session?.mood)

  if (!session) return null

  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center gap-3 border-b border-[hsl(var(--ink))]/[0.08] px-4 pt-[env(safe-area-inset-top)] md:px-6">
      <button
        type="button"
        className="icon-btn md:hidden"
        onClick={() => setSidebarOpen(true)}
        aria-label="Open chat history"
      >
        <Menu className="h-4 w-4" strokeWidth={1.5} />
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2.5">
          <h1 className="truncate text-[0.9375rem] font-medium leading-tight text-ink">
            {session.title}
          </h1>
          {session.messages.length > 0 && (
            <span className="hidden font-mono text-[0.75rem] tabular-nums text-muted-ink sm:inline">
              {session.messages.length}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1">
        {mood && (
          <span
            title="Current mood tone"
            className="mr-1 hidden items-center gap-2 rounded-md border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--card))] px-2.5 py-1 text-[0.75rem] text-soft sm:inline-flex"
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: `hsl(${mood.a})` }}
              aria-hidden="true"
            />
            {mood.label}
          </span>
        )}

        <button
          type="button"
          className="icon-btn"
          onClick={() => setBreathing(true)}
          aria-label="Open breathing pause"
          title="Breathing pause"
        >
          <Wind className="h-4 w-4" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          className="icon-btn"
          data-active={isFocusMode}
          onClick={toggleFocusMode}
          aria-label={isFocusMode ? 'Leave focus mode' : 'Enter focus mode'}
          title={isFocusMode ? 'Leave focus mode' : 'Focus mode'}
        >
          {isFocusMode ? (
            <Minimize2 className="h-4 w-4" strokeWidth={1.5} />
          ) : (
            <Maximize2 className="h-4 w-4" strokeWidth={1.5} />
          )}
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={() =>
            setPreferences({ theme: prefs.theme === 'night' ? 'paper' : 'night' })
          }
          aria-label={prefs.theme === 'night' ? 'Switch to daylight theme' : 'Switch to night theme'}
          title={prefs.theme === 'night' ? 'Daylight theme' : 'Night theme'}
        >
          {prefs.theme === 'night' ? (
            <Sun className="h-4 w-4" strokeWidth={1.5} />
          ) : (
            <Moon className="h-4 w-4" strokeWidth={1.5} />
          )}
        </button>

        <div className="relative">
          <button
            type="button"
            className="icon-btn"
            data-active={moreOpen}
            aria-label="More options"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((v) => !v)}
          >
            <MoreHorizontal className="h-4 w-4" strokeWidth={1.5} />
          </button>
          {moreOpen && (
            <>
              <button
                type="button"
                className="fixed inset-0 z-30 cursor-default"
                aria-label="Close menu"
                onClick={() => setMoreOpen(false)}
              />
              <div className="absolute right-0 top-11 z-40 w-48 overflow-hidden rounded-lg border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--popover))] p-1 shadow-lift">
                <button
                  type="button"
                  onClick={() => {
                    downloadSession(session)
                    setMoreOpen(false)
                  }}
                  className="flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-[0.8125rem] text-soft transition-colors duration-150 hover:bg-[hsl(var(--ink))]/[0.06] hover:text-ink"
                >
                  <Download className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                  <span>Export chat</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSettingsOpen(true)
                    setMoreOpen(false)
                  }}
                  className="flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-[0.8125rem] text-soft transition-colors duration-150 hover:bg-[hsl(var(--ink))]/[0.06] hover:text-ink"
                >
                  <SlidersHorizontal className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                  <span>Preferences</span>
                </button>
                <div className="my-1 h-px bg-[hsl(var(--ink))]/[0.08]" />
                <a
                  href="https://findahelpline.com"
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-[0.8125rem] text-[hsl(var(--lamp))] transition-colors duration-150 hover:bg-[hsl(var(--lamp))]/10"
                >
                  <LifeBuoy className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                  <span>Find a helpline</span>
                </a>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

export default ChatHeader
