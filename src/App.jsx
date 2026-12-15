import React from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { useAppStore } from '@/store/useAppStore.ts'
import { BackgroundField } from '@/components/BackgroundField.jsx'
import { Sidebar, MobileSidebar } from '@/components/Sidebar.jsx'
import { ChatHeader } from '@/components/ChatHeader.jsx'
import { ChatView } from '@/components/ChatView.jsx'
import { Composer } from '@/components/Composer.jsx'
import { SafetyCard } from '@/components/SafetyCard.jsx'
import { BreathingDialog } from '@/components/BreathingDialog.jsx'
import { GamesDialog } from '@/components/GamesDialog.jsx'
import { SettingsDialog } from '@/components/SettingsDialog.jsx'
import { AuthDialog } from '@/components/AuthDialog.jsx'
import { LandingPage } from '@/components/LandingPage.jsx'
import { CanvasPanel } from '@/components/CanvasPanel.jsx'
import { EASE_OUT } from '@/lib/motion.ts'
import { cn } from '@/lib/utils'

function initialView() {
  if (typeof window === 'undefined') return 'landing'
  if (window.location.hash === '#chat' || window.location.pathname === '/chat') {
    return 'chat'
  }
  return 'landing'
}

export function App() {
  const activeId = useAppStore((s) => s.activeId)
  const session = useAppStore((s) => s.sessions.find((x) => x.id === s.activeId))
  const prefs = useAppStore((s) => s.prefs)
  const isFocusMode = useAppStore((s) => s.isFocusMode)
  const createSession = useAppStore((s) => s.createSession)
  const setDraft = useAppStore((s) => s.setDraft)
  const setAuthOpen = useAppStore((s) => s.setAuthOpen)
  const initAuthAndSync = useAppStore((s) => s.initAuthAndSync)
  const [view, setView] = React.useState(initialView)

  React.useEffect(() => {
    if (!activeId) createSession()
  }, [activeId, createSession])

  React.useEffect(() => {
    initAuthAndSync()
  }, [initAuthAndSync])

  React.useEffect(() => {
    const root = document.documentElement
    const useDark = view === 'landing' || prefs.theme === 'night'
    root.classList.toggle('dark', useDark)
    root.style.colorScheme = useDark ? 'dark' : 'light'
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', useDark ? '#0b0e14' : '#f7f6f2')
  }, [prefs.theme, view])

  const enterChat = React.useCallback(
    (prefillDraft = '') => {
      if (!useAppStore.getState().activeId) {
        createSession()
      }
      if (prefillDraft) {
        setDraft(prefillDraft)
      }
      setView('chat')
      if (typeof window !== 'undefined') {
        window.history.replaceState(null, '', '#chat')
      }
      requestAnimationFrame(() => {
        const el = document.getElementById('ocita-composer')
        el?.focus()
        if (prefillDraft && el) {
          el.setSelectionRange(prefillDraft.length, prefillDraft.length)
        }
      })
    },
    [createSession, setDraft]
  )

  const goLanding = React.useCallback(() => {
    setView('landing')
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', window.location.pathname || '/')
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
  }, [])

  const crisisVisible = Boolean(
    session &&
      !session.safetyAcknowledged &&
      session.messages.some((message) => message.role === 'user' && message.crisis)
  )

  return (
    <MotionConfig reducedMotion={prefs.reduceMotion ? 'always' : 'user'}>
      <AnimatePresence mode="wait">
        {view === 'landing' ? (
          <motion.div
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.992 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className={cn(prefs.reduceMotion && 'reduce-motion')}
          >
            <LandingPage
              onEnterChat={enterChat}
              onOpenAuth={() => setAuthOpen(true)}
            />
            <AuthDialog />
          </motion.div>
        ) : (
          <motion.div
            key="chat"
            initial={{ opacity: 0, scale: 0.994 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
            className={cn(
              'relative flex h-[100dvh] w-full overflow-hidden',
              prefs.reduceMotion && 'reduce-motion'
            )}
          >
            <BackgroundField mood={session?.mood} />

            {!isFocusMode && <Sidebar onGoLanding={goLanding} />}

            <main className="relative z-10 flex h-full min-w-0 flex-1 flex-col">
              <ChatHeader />
              <ChatView />
              <AnimatePresence>
                {crisisVisible && (
                  <div className="relative z-20 pb-2">
                    <SafetyCard />
                  </div>
                )}
              </AnimatePresence>
              <Composer />
            </main>

            <CanvasPanel />

            <MobileSidebar onGoLanding={goLanding} />
            <BreathingDialog />
            <GamesDialog />
            <SettingsDialog />
            <AuthDialog />
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  )
}

export default App
