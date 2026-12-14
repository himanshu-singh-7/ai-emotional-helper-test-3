import React from 'react'
import { motion } from 'framer-motion'
import { Hand, Scissors, Mountain, RotateCcw } from 'lucide-react'
import { cn } from '@/lib/utils'

const CHOICES = [
  { id: 'rock', label: 'Rock', Icon: Mountain },
  { id: 'paper', label: 'Paper', Icon: Hand },
  { id: 'scissors', label: 'Scissors', Icon: Scissors },
]

function outcome(player, ai) {
  if (player === ai) return 'draw'
  if (
    (player === 'rock' && ai === 'scissors') ||
    (player === 'paper' && ai === 'rock') ||
    (player === 'scissors' && ai === 'paper')
  ) {
    return 'win'
  }
  return 'loss'
}

const WIN_LINES = [
  'Nice read—you beat me cleanly.',
  'Good call. Looks like your intuition is sharp today.',
  'You got me! Want to go again?',
]

const LOSS_LINES = [
  'I snuck that one in. Next round is yours.',
  'Paper/rock intuition got lucky there—rematch?',
  'Haha, I read that one. Go again whenever.',
]

const DRAW_LINES = [
  'Same choice—we’re on the same wavelength right now.',
  'Tie! Great minds think alike.',
  'Even match. Let’s break the tie.',
]

export function RpsGame({ onWin }) {
  const [scores, setScores] = React.useState({ you: 0, ocita: 0, draws: 0 })
  const [round, setRound] = React.useState(null)
  const [note, setNote] = React.useState('Pick one for a quick 10-second break.')

  const play = (choice) => {
    const ai = CHOICES[Math.floor(Math.random() * CHOICES.length)].id
    const res = outcome(choice, ai)
    setRound({ player: choice, ai, res })

    setScores((prev) => ({
      you: prev.you + (res === 'win' ? 1 : 0),
      ocita: prev.ocita + (res === 'loss' ? 1 : 0),
      draws: prev.draws + (res === 'draw' ? 1 : 0),
    }))

    if (res === 'win') {
      setNote(WIN_LINES[Math.floor(Math.random() * WIN_LINES.length)])
      onWin?.()
    } else if (res === 'loss') {
      setNote(LOSS_LINES[Math.floor(Math.random() * LOSS_LINES.length)])
    } else {
      setNote(DRAW_LINES[Math.floor(Math.random() * DRAW_LINES.length)])
    }
  }

  const reset = () => {
    setScores({ you: 0, ocita: 0, draws: 0 })
    setRound(null)
    setNote('Fresh score. Pick Rock, Paper, or Scissors.')
  }

  const playerObj = CHOICES.find((c) => c.id === round?.player)
  const aiObj = CHOICES.find((c) => c.id === round?.ai)

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--background))]/40 p-3 text-center">
        <div>
          <p className="text-[0.68rem] text-soft">You</p>
          <p className="font-serif text-2xl tabular-nums text-ink">{scores.you}</p>
        </div>
        <div>
          <p className="text-[0.68rem] text-soft">Ties</p>
          <p className="font-serif text-2xl tabular-nums text-soft">{scores.draws}</p>
        </div>
        <div>
          <p className="text-[0.68rem] text-soft">Ocita</p>
          <p className="font-serif text-2xl tabular-nums text-[hsl(var(--accent))]">{scores.ocita}</p>
        </div>
      </div>

      <div className="flex min-h-[7.5rem] items-center justify-center rounded-2xl border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--background))]/30 px-4 py-4">
        {round ? (
          <motion.div
            key={`${round.player}-${round.ai}-${scores.you}-${scores.ocita}-${scores.draws}`}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25 }}
            className="flex w-full items-center justify-around text-center"
          >
            <div>
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[hsl(var(--accent))]/35 bg-[hsl(var(--accent))]/10 text-ink">
                {playerObj && <playerObj.Icon className="h-5 w-5" />}
              </span>
              <p className="mt-1.5 text-[0.72rem] text-soft">You · {playerObj?.label}</p>
            </div>

            <span
              className={cn(
                'rounded-full px-3 py-1 text-[0.74rem] font-medium',
                round.res === 'win' && 'bg-[hsl(var(--accent))]/15 text-[hsl(var(--accent))]',
                round.res === 'loss' && 'bg-[hsl(var(--ink))]/[0.08] text-ink',
                round.res === 'draw' && 'bg-[hsl(var(--ink))]/[0.06] text-soft'
              )}
            >
              {round.res === 'win' ? 'You won' : round.res === 'loss' ? 'Ocita won' : 'Draw'}
            </span>

            <div>
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[hsl(var(--ink))]/15 bg-[hsl(var(--card))] text-[hsl(var(--accent))]">
                {aiObj && <aiObj.Icon className="h-5 w-5" />}
              </span>
              <p className="mt-1.5 text-[0.72rem] text-soft">Ocita · {aiObj?.label}</p>
            </div>
          </motion.div>
        ) : (
          <p className="text-sm text-soft">Choose your move below</p>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {CHOICES.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => play(id)}
            className="spring-hover flex flex-col items-center gap-1.5 rounded-2xl border border-[hsl(var(--ink))]/10 bg-[hsl(var(--card))]/70 py-3.5 text-ink transition-colors hover:border-[hsl(var(--accent))]/45 hover:bg-[hsl(var(--accent))]/[0.08]"
          >
            <Icon className="h-5 w-5 text-[hsl(var(--accent))]" />
            <span className="text-[0.8rem] font-medium">{label}</span>
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <p className="text-[0.76rem] text-soft">
          <span className="font-medium text-ink">Ocita:</span> {note}
        </p>
        <button
          type="button"
          onClick={reset}
          className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[0.72rem] text-soft hover:text-ink"
        >
          <RotateCcw className="h-3 w-3" /> Reset
        </button>
      </div>
    </div>
  )
}

export default RpsGame
