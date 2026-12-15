import React from 'react'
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
import { cn } from '@/lib/utils'

export function App() {
  const activeId = useAppStore((s) => s.activeId)
  const session = useAppStore((s) => s.sessions.find((x) => x.id === s.activeId))
  const prefs = useAppStore((s) => s.prefs)
  const isFocusMode = useAppStore((s) => s.isFocusMode)
  const createSession = useAppStore((s) => s.createSession)
  const initAuthAndSync = useAppStore((s) => s.initAuthAndSync)

  React.useEffect(() => {
    if (!activeId) createSession()
  }, [activeId, createSession])

  React.useEffect(() => {
    initAuthAndSync()
  }, [initAuthAndSync])

  React.useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', prefs.theme === 'night')
    root.style.colorScheme = prefs.theme === 'night' ? 'dark' : 'light'
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', prefs.theme === 'night' ? '#08101c' : '#f4f8fd')
  }, [prefs.theme])

  const crisisVisible = Boolean(
    session &&
      !session.safetyAcknowledged &&
      session.messages.some((message) => message.role === 'user' && message.crisis)
  )

  return (
    <div
      className={cn(
        'relative flex h-[100dvh] w-full overflow-hidden',
        prefs.reduceMotion && 'reduce-motion'
      )}
    >
      <BackgroundField mood={session?.mood} />

      {!isFocusMode && <Sidebar />}

      <main className="relative z-10 flex h-full min-w-0 flex-1 flex-col">
        <ChatHeader />
        <ChatView />
        {crisisVisible && (
          <div className="relative z-20 pb-2">
            <SafetyCard />
          </div>
        )}
        <Composer />
      </main>

      <MobileSidebar />
      <BreathingDialog />
      <GamesDialog />
      <SettingsDialog />
      <AuthDialog />
    </div>
  )
}

export default App
