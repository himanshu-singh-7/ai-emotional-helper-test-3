import React from 'react'
import { Chess } from 'chess.js'
import { RotateCcw, Undo2 } from 'lucide-react'
import { PresenceMark } from '@/components/Brand.jsx'
import { requestChessMove } from '@/services/api.ts'
import { cn } from '@/lib/utils'

const PIECE_UNICODE = {
  wp: '♙', wn: '♘', wb: '♗', wr: '♖', wq: '♕', wk: '♔',
  bp: '♟', bn: '♞', bb: '♝', br: '♜', bq: '♛', bk: '♚',
}

const PIECE_VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 }
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1']

function evaluateBoard(game) {
  if (game.isCheckmate()) return game.turn() === 'w' ? -99999 : 99999
  if (game.isDraw()) return 0

  const board = game.board()
  let score = 0
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c]
      if (!piece) continue
      const centerBonus = r >= 2 && r <= 5 && c >= 2 && c <= 5 ? 12 : 0
      const val = (PIECE_VALUE[piece.type] || 0) + centerBonus
      score += piece.color === 'b' ? val : -val
    }
  }
  return score
}

function localFallbackMove(fen) {
  const game = new Chess(fen)
  const moves = game.moves({ verbose: true })
  if (!moves.length) return null

  let bestMove = moves[0]
  let bestScore = -Infinity
  for (const move of moves) {
    game.move(move)
    if (game.isCheckmate()) {
      game.undo()
      return move
    }
    const replies = game.moves({ verbose: true })
    let score = 0
    if (!replies.length) {
      score = evaluateBoard(game)
    } else {
      let worst = Infinity
      for (const reply of replies) {
        game.move(reply)
        const s = evaluateBoard(game)
        game.undo()
        if (s < worst) worst = s
      }
      score = worst
    }
    game.undo()
    score += (Math.random() - 0.5) * 6
    if (score > bestScore) {
      bestScore = score
      bestMove = move
    }
  }
  return bestMove
}

export function ChessGame({ mood, onWin }) {
  const [fen, setFen] = React.useState(() => new Chess().fen())
  const [history, setHistory] = React.useState([])
  const [selected, setSelected] = React.useState(null)
  const [thinking, setThinking] = React.useState(false)
  const [lastMove, setLastMove] = React.useState(null)
  const [engineBadge, setEngineBadge] = React.useState('Clef')
  const [comment, setComment] = React.useState(
    'You’re White. Whenever you want a quiet mental reset, push any piece.'
  )
  const recordedWinRef = React.useRef(false)
  const epochRef = React.useRef(0)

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

    const currentEpoch = epochRef.current
    let cancelled = false
    setThinking(true)

    const runAiTurn = async () => {
      try {
        const res = await requestChessMove(fen, mood)
        if (cancelled || epochRef.current !== currentEpoch) return
        setFen(res.fen)
        setLastMove({ from: res.from, to: res.to })
        setEngineBadge(res.source === 'clef' ? 'Clef' : 'Engine')
        if (res.comment) setComment(res.comment)
      } catch {
        if (cancelled || epochRef.current !== currentEpoch) return
        const next = new Chess(fen)
        const move = localFallbackMove(fen)
        if (move) {
          next.move(move)
          setFen(next.fen())
          setLastMove({ from: move.from, to: move.to })
          setEngineBadge('Local')
          if (next.inCheck()) setComment('Check! Take your time finding a safe square.')
          else setComment('Your turn. No rush at all.')
        }
      } finally {
        if (!cancelled && epochRef.current === currentEpoch) {
          setThinking(false)
        }
      }
    }

    const timer = window.setTimeout(runAiTurn, 220)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [fen, game, isOver, mood])

  const reset = () => {
    epochRef.current += 1
    setFen(new Chess().fen())
    setHistory([])
    setSelected(null)
    setLastMove(null)
    setThinking(false)
    recordedWinRef.current = false
    setComment('Fresh board. You’re White—lead whenever you’re ready.')
  }

  const undo = () => {
    if (history.length === 0) return
    epochRef.current += 1
    const prevFen = history[history.length - 1]
    setHistory((h) => h.slice(0, -1))
    setFen(prevFen)
    setSelected(null)
    setLastMove(null)
    setThinking(false)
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

  const statusText = game.isCheckmate()
    ? game.turn() === 'b'
      ? 'You won by checkmate'
      : 'Ocita won by checkmate'
    : game.isDraw()
      ? 'Draw'
      : thinking
        ? `Ocita (${engineBadge}) is thinking…`
        : game.inCheck()
          ? 'Your turn — Check!'
          : 'Your turn (White)'

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex h-8 items-center gap-2 rounded-md border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--surface-2))] px-2.5 text-[0.75rem] font-medium text-ink">
          <span
            className={cn(
              'h-2 w-2 rounded-full',
              thinking ? 'bg-[hsl(var(--accent))]' : 'bg-[hsl(var(--accent))]/65'
            )}
          />
          {statusText}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={undo}
            disabled={history.length === 0}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[hsl(var(--ink))]/[0.1] px-2.5 text-[0.75rem] text-soft transition-colors duration-150 hover:text-ink disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[hsl(var(--ink))]/[0.1] px-2.5 text-[0.75rem] text-soft transition-colors duration-150 hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>New board</span>
          </button>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[336px] overflow-hidden rounded-lg border border-[hsl(var(--ink))]/[0.14] shadow-soft">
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
                    'relative flex aspect-square items-center justify-center select-none transition-colors',
                    isDark ? 'bg-[#3563a8]/35 dark:bg-[#234373]' : 'bg-[#f4f8ff] dark:bg-[#dce8f8]',
                    isLast && 'ring-2 ring-inset ring-sky-400/70',
                    isSelected && 'bg-sky-300/65 dark:bg-sky-500/45'
                  )}
                >
                  {piece && (
                    <span
                      className={cn(
                        'flex h-[78%] w-[78%] items-center justify-center rounded-full text-[1.35rem] leading-none sm:text-[1.5rem]',
                        piece.color === 'w'
                          ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/20'
                          : 'bg-slate-900 text-white shadow-sm ring-1 ring-white/25'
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
                          ? 'inset-0.5 border-2 border-sky-500'
                          : 'h-3 w-3 bg-sky-500/75 ring-2 ring-white/60'
                      )}
                    />
                  )}
                </button>
              )
            })
          )}
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-lg border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))] px-3.5 py-2.5">
        <PresenceMark size={18} className="mt-0.5 text-[hsl(var(--accent))]" />
        <p className="text-[0.8125rem] leading-relaxed text-soft">
          <span className="font-medium text-ink">Ocita ({engineBadge}):</span> {comment}
        </p>
      </div>
    </div>
  )
}

export default ChessGame
