import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Menu,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Download,
  SlidersHorizontal,
  LifeBuoy,
  Wind,
  PanelRight,
} from 'lucide-react'
import { useAppStore } from '@/store/useAppStore.ts'
import { moodConfig } from '@/hooks/useEmotionTheme.ts'
import { downloadSession } from '@/components/Sidebar.jsx'
import { ThemeToggle } from '@/components/ThemeToggle.jsx'
import { EASE_OUT, POPOVER_MOTION } from '@/lib/motion.ts'
import { cn } from '@/lib/utils'

export function ChatHeader() {
  const session = useAppStore((s) => s.sessions.find((x) => x.id === s.activeId))
  const isFocusMode = useAppStore((s) => s.isFocusMode)
  const setSidebarOpen = useAppStore((s) => s.setSidebarOpen)
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen)
  const setBreathing = useAppStore((s) => s.setBreathing)
  const toggleFocusMode = useAppStore((s) => s.toggleFocusMode)
  const canvasOpen = useAppStore((s) => s.canvasOpen)
  const openCanvas = useAppStore((s) => s.openCanvas)
  const closeCanvas = useAppStore((s) => s.closeCanvas)
  const [moreOpen, setMoreOpen] = React.useState(false)

  const mood = moodConfig(session?.mood)
  const hasArtifacts = Boolean(session?.messages?.some((m) => m.artifact))

  if (!session) return null

  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center gap-2.5 border-b border-[hsl(var(--ink))]/[0.08] px-3.5 pt-[env(safe-area-inset-top)] sm:gap-3 md:px-6">
      <button
        type="button"
        className="icon-btn md:hidden"
        onClick={() => setSidebarOpen(true)}
        aria-label="Open chat history"
      >
        <Menu className="h-4 w-4" strokeWidth={1.6} />
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h1 className="truncate text-[0.9375rem] font-medium leading-tight text-ink">
            {session.title}
          </h1>
          {session.messages.length > 0 && !canvasOpen && (
            <span className="hidden font-mono text-[0.75rem] tabular-nums text-muted-ink sm:inline">
              {session.messages.length}
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <AnimatePresence mode="wait">
          {mood && !canvasOpen && (
            <motion.span
              key={mood.value}
              initial={{ opacity: 0, scale: 0.95, y: -2 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.18, ease: EASE_OUT }}
              title="Current mood tone"
              className="mr-1 hidden items-center gap-2 rounded-md border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] px-2.5 py-1 text-[0.75rem] text-soft lg:inline-flex"
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: `hsl(${mood.a})` }}
                aria-hidden="true"
              />
              {mood.label}
            </motion.span>
          )}
        </AnimatePresence>

        {hasArtifacts && (
          <button
            type="button"
            className="pill mr-0.5 h-8 px-2.5 py-1 text-[0.75rem]"
            data-active={canvasOpen}
            onClick={() => (canvasOpen ? closeCanvas() : openCanvas())}
            aria-label={canvasOpen ? 'Hide study canvas' : 'Open study canvas'}
            title={canvasOpen ? 'Hide canvas' : 'Open canvas'}
          >
            <PanelRight className="h-3.5 w-3.5" strokeWidth={1.65} />
            <span className="hidden sm:inline">Canvas</span>
          </button>
        )}

        {/* Secondary calming controls stay inline when wide & unsplit, otherwise live cleanly inside More (...) */}
        <button
          type="button"
          className={cn(
            'inline-flex h-8 items-center gap-1.5 rounded-md border border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--card))]/70 px-2.5 text-[0.75rem] font-medium text-soft transition-colors hover:border-[hsl(var(--ink))]/20 hover:text-ink',
            canvasOpen ? 'hidden' : 'hidden lg:inline-flex'
          )}
          onClick={() => setBreathing(true)}
          aria-label="Open breathing pause"
          title="Breathing pause"
        >
          <Wind className="h-3.5 w-3.5 text-[hsl(var(--accent))]" strokeWidth={1.65} />
          <span>Breathe</span>
        </button>

        <button
          type="button"
          className={cn(
            'inline-flex h-8 items-center gap-1.5 rounded-md border border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--card))]/70 px-2.5 text-[0.75rem] font-medium text-soft transition-colors hover:border-[hsl(var(--ink))]/20 hover:text-ink data-[active=true]:border-[hsl(var(--accent))]/45 data-[active=true]:text-ink',
            canvasOpen ? 'hidden' : 'hidden lg:inline-flex'
          )}
          data-active={isFocusMode}
          onClick={toggleFocusMode}
          aria-label={isFocusMode ? 'Leave focus mode' : 'Enter focus mode'}
          title={isFocusMode ? 'Leave focus mode' : 'Focus mode'}
        >
          {isFocusMode ? (
            <Minimize2 className="h-3.5 w-3.5" strokeWidth={1.65} />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.65} />
          )}
          <span>{isFocusMode ? 'Unfocus' : 'Focus'}</span>
        </button>

        <div className={cn(canvasOpen && 'hidden sm:block')}>
          <ThemeToggle className="mx-0.5" showLabels={!canvasOpen} />
        </div>

        <div className="relative">
          <button
            type="button"
            className="icon-btn press-scale"
            data-active={moreOpen}
            aria-label="More options"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((v) => !v)}
          >
            <MoreHorizontal className="h-4 w-4" strokeWidth={1.6} />
          </button>
          <AnimatePresence>
            {moreOpen && (
              <>
                <button
                  type="button"
                  className="fixed inset-0 z-30 cursor-default"
                  aria-label="Close menu"
                  onClick={() => setMoreOpen(false)}
                />
                <motion.div
                  {...POPOVER_MOTION}
                  style={{ transformOrigin: 'top right' }}
                  className="absolute right-0 top-11 z-40 w-52 overflow-hidden rounded-lg border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--popover))] p-1 shadow-lift"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setBreathing(true)
                      setMoreOpen(false)
                    }}
                    className={cn(
                      'flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-[0.8125rem] text-soft transition-colors duration-150 hover:bg-[hsl(var(--ink))]/[0.06] hover:text-ink',
                      !canvasOpen && 'lg:hidden'
                    )}
                  >
                    <Wind className="h-4 w-4 shrink-0 text-[hsl(var(--accent))]" strokeWidth={1.6} />
                    <span>Breathing pause</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      toggleFocusMode()
                      setMoreOpen(false)
                    }}
                    className={cn(
                      'flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-[0.8125rem] text-soft transition-colors duration-150 hover:bg-[hsl(var(--ink))]/[0.06] hover:text-ink',
                      !canvasOpen && 'lg:hidden'
                    )}
                  >
                    {isFocusMode ? (
                      <Minimize2 className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                    ) : (
                      <Maximize2 className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                    )}
                    <span>{isFocusMode ? 'Leave focus mode' : 'Focus mode'}</span>
                  </button>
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
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  )
}

export default ChatHeader
