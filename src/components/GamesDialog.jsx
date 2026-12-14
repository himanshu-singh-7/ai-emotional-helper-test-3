import React from 'react'
import { useAppStore } from '@/store/useAppStore.ts'
import { Modal } from '@/components/Modal.jsx'
import { ChessGame } from '@/components/games/ChessGame.jsx'
import { RpsGame } from '@/components/games/RpsGame.jsx'
import { QuizGame } from '@/components/games/QuizGame.jsx'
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
      title="Play together"
      description="A calm brain break with Ocita. Whenever you’re ready, jump back into chat."
      className="max-w-xl"
    >
      <div
        role="tablist"
        aria-label="Inbuilt games"
        className="mb-4 flex gap-1 rounded-xl border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--ink))]/[0.03] p-1"
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'flex-1 rounded-lg px-2.5 py-1.5 text-[0.75rem] font-medium transition-colors',
              tab === t.id
                ? 'bg-[hsl(var(--card))] text-ink shadow-soft'
                : 'text-soft hover:text-ink'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'chess' && <ChessGame mood={mood} onWin={() => recordGameWin('chess')} />}
      {tab === 'rps' && <RpsGame onWin={() => recordGameWin('rps')} />}
      {tab === 'quiz' && <QuizGame onWin={() => recordGameWin('quiz')} />}

      <div className="mt-4 flex items-center justify-between border-t border-[hsl(var(--ink))]/[0.08] pt-3 text-[0.7rem] text-soft">
        <span>
          Shared wins: {gameStats.chessWins} chess · {gameStats.rpsWins} RPS · {gameStats.quizWins} quiz
        </span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-[0.76rem] text-soft transition-colors hover:text-ink"
        >
          Back to chat
        </button>
      </div>
    </Modal>
  )
}

export default GamesDialog
