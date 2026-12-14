import React from 'react'
import { Chess } from 'chess.js'
import { RotateCcw, Undo2, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

const PIECE_UNICODE = {
  wp: '♙', wn: '♘', wb: '♗', wr: '♖', wq: '♕', wk: '♔',
  bp: '♟', bn: '♞', bb: '♝', br: '♜', bq: '♛', bk: '♚',
}

const PIECE_VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 }

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1']

function evaluateBoard(game) {
  if (game.isCheckmate()) {
    return game.turn() === 'w' ? -99999 : 99999
  }
  if (game.isDraw()) return 0

  const board = game.board()
  let score = 0
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c]
      if (!piece) continue
      const centerBonus =
        r >= 2 && r <= 5 && c >= 2 && c <= 5 ? 12 : 0
      const val = (PIECE_VALUE[piece.type] || 0) + centerBonus
      score += piece.color === 'b' ? val : -val
    }
  }
  return score
}

function pickAiMove(game, difficulty) {
  const moves = game.moves({ verbose: true })
  if (!moves.length) return null

  if (difficulty === 'friendly' && Math.random() < 0.35) {
    const captures = moves.filter((m) => m.captured)
    if (captures.length && Math.random() < 0.6) {
      return captures[Math.floor(Math.random() * captures.length)]
    }
    return moves[Math.floor(Math.random() * moves.length)]
  }

  let bestMove = moves[0]
  let bestScore = -Infinity

  for (const move of moves) {
    game.move(move)
    let score
    if (game.isCheckmate()) {
      game.undo()
      return move
    }
    const replies = game.moves({ verbose: true })
    if (!replies.length) {
      score = evaluateBoard(game)
    } else {
      let worstReply = Infinity
      for (const reply of replies) {
        game.move(reply)
        const s = evaluateBoard(game)
        game.undo()
        if (s < worstReply) worstReply = s
      }
      score = worstReply
    }
    game.undo()
    // Tiny jitter so Ocita doesn't play identical lines every game
    score += (Math.random() - 0.5) * 8
    if (score > bestScore) {
      bestScore = score
      bestMove = move
    }
  }
  return bestMove
}

const FRIENDLY_LINES = [
  'Your move. No clock, take all the time you want.',
  'Good move—let me think for a second.',
  'Nice positioning. Keeping me on my toes.',
  'Solid defense. Let’s see how this opens up.',
]

export function ChessGame({ onWin }) {
  const [fen, setFen] = React.useState(() => new Chess().fen())
  const [history, setHistory] = React.useState([])
  const [selected, setSelected] = React.useState(null)
  const [difficulty, setDifficulty] = React.useState('friendly')
  const [thinking, setThinking] = React.useState(false)
  const [lastMove, setLastMove] = React.useState(null)
  const [comment, setComment] = React.useState(
    'You’re White. Whenever you want a quiet mental reset, just push a pawn.'
  )
  const recordedWinRef = React.useRef(false)

  const game = React.useMemo(() => new Chess(fen), [fen])
  const board = game.board()
  const isOver = game.isGameOver()

  const legalTargets = React.useMemo(() => {
    if (!selected || game.turn() !== 'w' || isOver) return new Set()
    const moves = game.moves({ square: selected, verbose: true })
    return new Set(moves.map((m) => m.to))
  }, [selected, game, isOver])

  React.useEffect(() => {
    if (!isOver) {
      recordedWinRef.current = false
      return
    }
    if (game.isCheckmate() && game.turn() === 'b' && !recordedWinRef.current) {
      recordedWinRef.current = true
      setComment('Checkmate—you got me! Sharp endgame.')
      onWin?.()
    } else if (game.isCheckmate() && game.turn() === 'w') {
      setComment('Checkmate—good fight though. Want a rematch?')
    } else if (game.isDraw()) {
      setComment('A draw. Honestly, a peaceful way to end a board.')
    }
  }, [isOver, game, onWin])

  React.useEffect(() => {
    if (game.turn() !== 'b' || isOver) return
    setThinking(true)
    const timer = window.setTimeout(() => {
      const next = new Chess(fen)
      const move = pickAiMove(next, difficulty)
      if (move) {
        next.move(move)
        setFen(next.fen())
        setLastMove({ from: move.from, to: move.to })
        if (next.inCheck() && !next.isCheckmate()) {
          setComment('Check! Take your time finding a safe square.')
        } else if (move.captured) {
          setComment('Ooh, I had to take that piece. Your turn.')
        } else {
          setComment(FRIENDLY_LINES[Math.floor(Math.random() * FRIENDLY_LINES.length)])
        }
      }
      setThinking(false)
    }, 360)
    return () => window.clearTimeout(timer)
  }, [fen, game, isOver, difficulty])

  const reset = () => {
    setFen(new Chess().fen())
    setHistory([])
    setSelected(null)
    setLastMove(null)
    setThinking(false)
    recordedWinRef.current = false
    setComment('Fresh board. You’re White—lead whenever you’re ready.')
  }

  const undo = () => {
    if (thinking || history.length === 0) return
    const prevFen = history[history.length - 1]
    setHistory((h) => h.slice(0, -1))
    setFen(prevFen)
    setSelected(null)
    setLastMove(null)
    setComment('No problem—let’s take that move back.')
  }

  const handleSquareClick = (square) => {
    if (thinking || isOver || game.turn() !== 'w') return

    if (selected && legalTargets.has(square)) {
      const next = new Chess(fen)
      const move = next.move({ from: selected, to: square, promotion: 'q' })
      if (move) {
        setHistory((h) => [...h, fen])
        setFen(next.fen())
        setLastMove({ from: move.from, to: move.to })
        setSelected(null)
        return
      }
    }

    const piece = game.get(square)
    if (piece && piece.color === 'w') {
      setSelected((prev) => (prev === square ? null : square))
    } else {
      setSelected(null)
    }
  }

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 rounded-full border border-[hsl(var(--ink))]/10 bg-[hsl(var(--ink))]/[0.03] p-0.5">
          {[
            { id: 'friendly', label: 'Friendly' },
            { id: 'balanced', label: 'Balanced' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setDifficulty(opt.id)}
              className={cn(
                'rounded-full px-3 py-1 text-[0.72rem] font-medium transition-colors',
                difficulty === opt.id
                  ? 'bg-[hsl(var(--accent))]/[0.18] text-ink'
                  : 'text-soft hover:text-ink'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={undo}
            disabled={thinking || history.length === 0}
            className="inline-flex items-center gap-1 rounded-full border border-[hsl(var(--ink))]/10 px-3 py-1 text-[0.72rem] text-soft transition-colors hover:text-ink disabled:opacity-40"
          >
            <Undo2 className="h-3 w-3" /> Undo
          </button>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 rounded-full border border-[hsl(var(--ink))]/10 px-3 py-1 text-[0.72rem] text-soft transition-colors hover:text-ink"
          >
            <RotateCcw className="h-3 w-3" /> New board
          </button>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[330px] overflow-hidden rounded-xl border border-[hsl(var(--ink))]/15 shadow-soft">
        <div className="grid grid-cols-8">
          {RANKS.map((rank, rIdx) =>
            FILES.map((file, cIdx) => {
              const sq = `${file}${rank}`
              const piece = board[rIdx][cIdx]
              const isDark = (rIdx + cIdx) % 2 === 1
              const isSelected = selected === sq
              const isTarget = legalTargets.has(sq)
              const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq)

              return (
                <button
                  key={sq}
                  type="button"
                  onClick={() => handleSquareClick(sq)}
                  aria-label={`Square ${sq}${piece ? ` ${piece.color === 'w' ? 'White' : 'Black'} ${piece.type}` : ''}`}
                  className={cn(
                    'relative flex aspect-square items-center justify-center text-[1.45rem] leading-none transition-colors select-none sm:text-[1.65rem]',
                    isDark
                      ? 'bg-[hsl(var(--accent))]/[0.24]'
                      : 'bg-[hsl(var(--card))]',
                    isLast && 'ring-1 ring-inset ring-[hsl(var(--accent))]/55',
                    isSelected && 'bg-[hsl(var(--accent))]/45'
                  )}
                >
                  {piece && (
                    <span
                      className={cn(
                        'drop-shadow-sm',
                        piece.color === 'w'
                          ? 'text-ink'
                          : 'text-[hsl(var(--accent))]'
                      )}
                    >
                      {PIECE_UNICODE[`${piece.color}${piece.type}`]}
                    </span>
                  )}
                  {isTarget && (
                    <span
                      className={cn(
                        'pointer-events-none absolute rounded-full',
                        piece
                          ? 'inset-1 border-2 border-[hsl(var(--accent))]'
                          : 'h-2.5 w-2.5 bg-[hsl(var(--accent))]/70'
                      )}
                    />
                  )}
                </button>
              )
            })
          )}
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--background))]/45 px-3.5 py-2.5">
        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[hsl(var(--accent))]" />
        <p className="text-[0.78rem] leading-relaxed text-soft">
          <span className="font-medium text-ink">Ocita:</span>{' '}
          {thinking ? 'Thinking…' : comment}
        </p>
      </div>
    </div>
  )
}

export default ChessGame
