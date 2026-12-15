import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useAppStore } from '@/store/useAppStore.ts'
import { Modal } from '@/components/Modal.jsx'
import { ChessGame } from '@/components/games/ChessGame.jsx'
import { RpsGame } from '@/components/games/RpsGame.jsx'
import { QuizGame } from '@/components/games/QuizGame.jsx'
import { EASE_OUT, SPRING_SNAPPY } from '@/lib/motion.ts'
import { cn } from '@/lib/utils'

const TABS = [
  { id: 'chess', label: 'Chess' },
  { id: 'rps', label: 'Rock · Paper · Scissors' },
  { id: 'quiz', label: 'Quiz Duel' },
]

export function GamesDialog() {
  const open = useAppStore((s) => s.gamesOpen)
  const setOpen = useAppStore((s) => s.setGamesOpen)
  const tab = useAppStore((s) => s.activeGame)
  const setTab = useAppStore((s) => s.setActiveGame)
  const mood = useAppStore((s) => s.sessions.find((x) => x.id === s.activeId)?.mood)
  const gameStats = useAppStore((s) => s.gameStats)
  const recordGameWin = useAppStore((s) => s.recordGameWin)

  return (
    <Modal
      open={open}
      onOpenChange={(next) => setOpen(next)}
      title="Short break"
      description="Step away from heavy thoughts for a couple of minutes."
      className="max-w-xl"
    >
      <div
        role="tablist"
        aria-label="Inbuilt games"
        className="mb-4 flex gap-1 rounded-lg border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))] p-1"
      >
        {TABS.map((t) => {
          const active = tab === t.id
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={cn(
                'relative h-8 flex-1 rounded-sm px-2.5 text-[0.75rem] font-medium transition-colors duration-150',
                active ? 'text-ink' : 'text-soft hover:text-ink'
              )}
            >
              {active && (
                <motion.span
                  layoutId="games-tab-pill"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-sm bg-[hsl(var(--card))] shadow-soft"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">{t.label}</span>
            </button>
          )
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18, ease: EASE_OUT }}
        >
          {tab === 'chess' && <ChessGame mood={mood} onWin={() => recordGameWin('chess')} />}
          {tab === 'rps' && <RpsGame onWin={() => recordGameWin('rps')} />}
          {tab === 'quiz' && <QuizGame onWin={() => recordGameWin('quiz')} />}
        </motion.div>
      </AnimatePresence>

      <div className="mt-4 flex items-center justify-between border-t border-[hsl(var(--ink))]/[0.08] pt-3 text-[0.75rem] text-muted-ink">
        <span className="font-mono tabular-nums">
          Wins: {gameStats.chessWins} chess · {gameStats.rpsWins} RPS · {gameStats.quizWins} quiz
        </span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="h-8 rounded-md px-2.5 text-[0.8125rem] text-soft transition-colors duration-150 hover:text-ink"
        >
          Back to chat
        </button>
      </div>
    </Modal>
  )
}

export default GamesDialog
