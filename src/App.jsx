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
import { PresenceMark } from '@/components/Brand.jsx'
import { LandingPage } from '@/components/LandingPage.jsx'
import { CanvasPanel } from '@/components/CanvasPanel.jsx'
import { ThemeToggle } from '@/components/ThemeToggle.jsx'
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
  const user = useAppStore((s) => s.user)
  const authChecked = useAppStore((s) => s.authChecked)
  const prefs = useAppStore((s) => s.prefs)
  const isFocusMode = useAppStore((s) => s.isFocusMode)
  const createSession = useAppStore((s) => s.createSession)
  const setDraft = useAppStore((s) => s.setDraft)
  const setAuthOpen = useAppStore((s) => s.setAuthOpen)
  const initAuthAndSync = useAppStore((s) => s.initAuthAndSync)
  const [view, setView] = React.useState(initialView)
  const pendingEnterRef = React.useRef(false)

  React.useEffect(() => {
    if (!activeId) createSession()
  }, [activeId, createSession])

  React.useEffect(() => {
    initAuthAndSync()
  }, [initAuthAndSync])

  React.useEffect(() => {
    const root = document.documentElement
    const useDark = prefs.theme === 'night'
    root.classList.toggle('dark', useDark)
    root.style.colorScheme = useDark ? 'dark' : 'light'
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', useDark ? '#0b0e14' : '#ffffff')
  }, [prefs.theme])

  const openChatRoom = React.useCallback(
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
        const targetDraft = prefillDraft || useAppStore.getState().draft
        if (targetDraft && el) {
          el.setSelectionRange(targetDraft.length, targetDraft.length)
        }
      })
    },
    [createSession, setDraft]
  )

  const enterChat = React.useCallback(
    (prefillDraft = '') => {
      if (!useAppStore.getState().user) {
        if (prefillDraft) {
          setDraft(prefillDraft)
        }
        pendingEnterRef.current = true
        setAuthOpen(true, 'signup')
        return
      }
      openChatRoom(prefillDraft)
    },
    [openChatRoom, setAuthOpen, setDraft]
  )

  React.useEffect(() => {
    if (user && pendingEnterRef.current) {
      pendingEnterRef.current = false
      openChatRoom()
    }
  }, [user, openChatRoom])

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
              onOpenAuth={(mode = 'login') => setAuthOpen(true, mode)}
            />
            <AuthDialog />
          </motion.div>
        ) : !user ? (
          <motion.div
            key="auth-gate"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className={cn(
              'relative flex min-h-[100dvh] w-full flex-col items-center justify-center px-5 py-10',
              prefs.reduceMotion && 'reduce-motion'
            )}
          >
            <BackgroundField mood={null} />
            <div className="fixed right-5 top-5 z-20">
              <ThemeToggle />
            </div>
            <div className="relative z-10 w-full max-w-md rounded-2xl border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] p-7 text-center shadow-lift">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[hsl(var(--accent))]/12 text-[hsl(var(--accent))]">
                <PresenceMark size={26} />
              </div>
              {!authChecked ? (
                <>
                  <h1 className="mt-4 text-[1.125rem] font-semibold text-ink">
                    Checking your session…
                  </h1>
                  <p className="mt-1.5 text-[0.875rem] text-soft">
                    One second while we verify your student account.
                  </p>
                </>
              ) : (
                <>
                  <h1 className="mt-4 text-[1.25rem] font-semibold tracking-tight text-ink">
                    Log in or sign up to enter Ocita
                  </h1>
                  <p className="mt-2 text-[0.875rem] leading-relaxed text-soft">
                    Create a free student account first so your chats, uploaded notes, quizzes, and
                    memory stay private to you.
                  </p>
                  <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => setAuthOpen(true, 'signup')}
                      className="press-scale flex h-10 flex-1 items-center justify-center rounded-md bg-[hsl(var(--accent))] px-4 text-[0.875rem] font-medium text-[hsl(var(--accent-foreground))] shadow-inset transition-opacity hover:opacity-90"
                    >
                      Create account
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthOpen(true, 'login')}
                      className="flex h-10 flex-1 items-center justify-center rounded-md border border-[hsl(var(--ink))]/[0.14] bg-[hsl(var(--surface-2))] px-4 text-[0.875rem] font-medium text-ink transition-colors hover:bg-[hsl(var(--ink))]/[0.06]"
                    >
                      Log in
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={goLanding}
                    className="mt-4 text-[0.8125rem] text-muted-ink transition-colors hover:text-ink"
                  >
                    ← Back to home
                  </button>
                </>
              )}
            </div>
            <p className="relative z-10 mt-5 max-w-md text-center text-[0.75rem] leading-relaxed text-muted-ink">
              In a crisis right now? Call or text{' '}
              <span className="font-medium text-ink">988</span> (US/Canada) or visit{' '}
              <a
                href="https://findahelpline.com"
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-ink"
              >
                findahelpline.com
              </a>
              .
            </p>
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
