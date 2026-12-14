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
} from 'lucide-react'
import { useAppStore } from '@/store/useAppStore.ts'
import { MoodIcon } from '@/components/MoodIcon.jsx'
import { moodConfig } from '@/hooks/useEmotionTheme.ts'
import { downloadSession } from '@/components/Sidebar.jsx'

export function ChatHeader() {
  const session = useAppStore((s) => s.sessions.find((x) => x.id === s.activeId))
  const prefs = useAppStore((s) => s.prefs)
  const isFocusMode = useAppStore((s) => s.isFocusMode)
  const setSidebarOpen = useAppStore((s) => s.setSidebarOpen)
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen)
  const toggleFocusMode = useAppStore((s) => s.toggleFocusMode)
  const setPreferences = useAppStore((s) => s.setPreferences)
  const [moreOpen, setMoreOpen] = React.useState(false)

  const mood = moodConfig(session?.mood)

  if (!session) return null

  return (
    <header className="relative z-30 flex h-16 shrink-0 items-center gap-2 border-b border-[hsl(var(--ink))]/[0.08] px-3 pt-[env(safe-area-inset-top)] md:px-6">
      <button
        type="button"
        className="icon-btn md:hidden"
        onClick={() => setSidebarOpen(true)}
        aria-label="Open chat history"
      >
        <Menu className="h-[1.125rem] w-[1.125rem]" />
      </button>

      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[0.92rem] font-medium leading-tight text-ink">
          {session.title}
        </h1>
        <p className="mt-0.5 hidden text-[0.7rem] text-soft sm:block">
          {session.messages.length === 0
            ? 'Nothing said yet. Take your time.'
            : `${session.messages.length} ${session.messages.length === 1 ? 'note' : 'notes'}`}
        </p>
      </div>

      <div className="flex items-center gap-1">
        {mood && (
          <span
            title="Detected mood tone"
            className="hidden items-center gap-1.5 rounded-full border border-[hsl(var(--ink))]/10 bg-[hsl(var(--card))]/50 px-3 py-1 text-[0.72rem] text-soft sm:inline-flex"
          >
            <MoodIcon name={mood.icon} className="h-3.5 w-3.5 text-[hsl(var(--accent))]" />
            {mood.label}
          </span>
        )}

        <button
          type="button"
          className="icon-btn"
          data-active={isFocusMode}
          onClick={toggleFocusMode}
          aria-label={isFocusMode ? 'Leave focus mode' : 'Enter focus mode'}
          title={isFocusMode ? 'Leave focus mode' : 'Focus mode'}
        >
          {isFocusMode ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={() =>
            setPreferences({ theme: prefs.theme === 'night' ? 'paper' : 'night' })
          }
          aria-label={prefs.theme === 'night' ? 'Switch to daylight theme' : 'Switch to night theme'}
          title="Change light"
        >
          {prefs.theme === 'night' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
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
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {moreOpen && (
            <>
              <button
                type="button"
                className="fixed inset-0 z-30 cursor-default"
                aria-label="Close menu"
                onClick={() => setMoreOpen(false)}
              />
              <div className="absolute right-0 top-11 z-40 w-48 overflow-hidden rounded-xl border border-[hsl(var(--ink))]/10 bg-[hsl(var(--card))] p-1 shadow-lift">
                <button
                  type="button"
                  onClick={() => {
                    downloadSession(session)
                    setMoreOpen(false)
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-soft hover:bg-[hsl(var(--ink))]/5 hover:text-ink"
                >
                  <Download className="h-3.5 w-3.5" /> Export this chat
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSettingsOpen(true)
                    setMoreOpen(false)
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-soft hover:bg-[hsl(var(--ink))]/5 hover:text-ink"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" /> Preferences
                </button>
                <div className="my-1 h-px bg-[hsl(var(--ink))]/[0.08]" />
                <a
                  href="https://findahelpline.com"
                  target="_blank"
                  rel="noreferrer"
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-[hsl(var(--lamp))] hover:bg-[hsl(var(--lamp))]/10"
                >
                  <LifeBuoy className="h-3.5 w-3.5" /> Find a helpline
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
