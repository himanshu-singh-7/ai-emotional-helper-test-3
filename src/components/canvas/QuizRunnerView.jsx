import React from 'react'
import {
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  MessageSquarePlus,
  RotateCcw,
  XCircle,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const LETTERS = ['A', 'B', 'C', 'D', 'E']

export function quizToMarkdown(artifact) {
  const lines = [`# ${artifact.title}`, '']
  if (artifact.topic) lines.push(`Topic: ${artifact.topic}`, '')
  artifact.questions.forEach((q, idx) => {
    lines.push(`### ${idx + 1}. ${q.prompt}`)
    if (q.type === 'mcq' && q.options?.length) {
      q.options.forEach((opt, oi) => {
        const mark = oi === q.correctIndex ? ' (correct)' : ''
        lines.push(`- ${LETTERS[oi] || oi + 1}. ${opt}${mark}`)
      })
    } else if (q.acceptableAnswers?.length) {
      lines.push(`Answer: ${q.acceptableAnswers.join(' / ')}`)
    }
    if (q.explanation) lines.push(`Explanation: ${q.explanation}`)
    lines.push('')
  })
  return lines.join('\n')
}

function isShortAnswerCorrect(input, acceptableAnswers = []) {
  const norm = input.trim().toLowerCase()
  if (!norm) return false
  return acceptableAnswers.some((ans) => {
    const target = String(ans).trim().toLowerCase()
    return target && (norm === target || norm.includes(target) || target.includes(norm))
  })
}

export function QuizRunnerView({ artifact, onSendResultsToOcita }) {
  const allQuestions = artifact?.questions ?? []
  const [questionIds, setQuestionIds] = React.useState(() => allQuestions.map((q) => q.id))
  const [cursor, setCursor] = React.useState(0)
  const [answers, setAnswers] = React.useState({})
  const [checked, setChecked] = React.useState({})
  const [hintsOpen, setHintsOpen] = React.useState({})
  const [finished, setFinished] = React.useState(false)

  React.useEffect(() => {
    setQuestionIds((artifact?.questions ?? []).map((q) => q.id))
    setCursor(0)
    setAnswers({})
    setChecked({})
    setHintsOpen({})
    setFinished(false)
  }, [artifact?.id, artifact?.questions])

  const activeQuestions = React.useMemo(
    () => allQuestions.filter((q) => questionIds.includes(q.id)),
    [allQuestions, questionIds]
  )

  const current = activeQuestions[cursor]
  if (!allQuestions.length) return null

  const evaluate = (q, val) => {
    if (!q) return false
    if (q.type === 'mcq') return val === q.correctIndex
    return isShortAnswerCorrect(String(val || ''), q.acceptableAnswers)
  }

  const scoreCount = activeQuestions.reduce(
    (acc, q) => acc + (evaluate(q, answers[q.id]) ? 1 : 0),
    0
  )

  const restart = (ids = allQuestions.map((q) => q.id)) => {
    setQuestionIds(ids)
    setCursor(0)
    setAnswers({})
    setChecked({})
    setHintsOpen({})
    setFinished(false)
  }

  if (finished) {
    const pct = Math.round((scoreCount / activeQuestions.length) * 100)
    const missedIds = activeQuestions
      .filter((q) => !evaluate(q, answers[q.id]))
      .map((q) => q.id)

    return (
      <div className="overlay-scroll flex h-full flex-col overflow-y-auto p-4 md:p-6">
        <div className="rounded-xl border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--surface-2))] p-5">
          <p className="font-mono text-[0.6875rem] uppercase tracking-wider text-muted-ink">
            Quiz Complete
          </p>
          <div className="mt-2 flex items-baseline justify-between gap-4">
            <h3 className="text-[1.5rem] font-semibold tabular-nums text-ink">
              {scoreCount} / {activeQuestions.length}
            </h3>
            <span className="font-mono text-[1rem] font-medium tabular-nums text-[hsl(var(--accent))]">
              {pct}%
            </span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[hsl(var(--ink))]/[0.08]">
            <div
              className="h-full rounded-full bg-[hsl(var(--accent))] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="mt-3 text-[0.875rem] leading-relaxed text-soft">
            {pct >= 80
              ? 'Solid recall. You know this material well.'
              : pct >= 50
                ? 'Good progress. Reviewing the missed ones will lock it in.'
                : 'Tough set—that is exactly what practice runs are for.'}
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {missedIds.length > 0 && (
              <button
                type="button"
                onClick={() => restart(missedIds)}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[hsl(var(--accent))] px-3 text-[0.8125rem] font-medium text-[hsl(var(--accent-foreground))] transition-opacity hover:opacity-90"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>Retry {missedIds.length} missed</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => restart(allQuestions.map((q) => q.id))}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[hsl(var(--ink))]/[0.12] bg-[hsl(var(--card))] px-3 text-[0.8125rem] font-medium text-ink transition-colors hover:bg-[hsl(var(--surface-2))]"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>Retake all</span>
            </button>
            {onSendResultsToOcita && (
              <button
                type="button"
                onClick={() => {
                  const missedPrompts = activeQuestions
                    .filter((q) => !evaluate(q, answers[q.id]))
                    .map((q) => `"${q.prompt}"`)
                    .slice(0, 3)
                  const msg =
                    missedPrompts.length > 0
                      ? `I just finished the "${artifact.title}" quiz and got ${scoreCount}/${activeQuestions.length} (${pct}%). Can we quickly review what I missed: ${missedPrompts.join(', ')}?`
                      : `I just finished the "${artifact.title}" quiz and got ${scoreCount}/${activeQuestions.length} (${pct}%)!`
                  onSendResultsToOcita(msg)
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[hsl(var(--ink))]/[0.12] bg-[hsl(var(--card))] px-3 text-[0.8125rem] font-medium text-soft transition-colors hover:text-ink"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>Review with Ocita</span>
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {activeQuestions.map((q, idx) => {
            const ok = evaluate(q, answers[q.id])
            const correctLabel =
              q.type === 'mcq'
                ? q.options[q.correctIndex]
                : q.acceptableAnswers?.[0] || ''
            return (
              <div
                key={q.id}
                className="rounded-xl border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--card))] p-3.5"
              >
                <div className="flex items-start gap-2.5">
                  {ok ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--danger))]" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[0.875rem] font-medium text-ink">
                      {idx + 1}. {q.prompt}
                    </p>
                    {!ok && correctLabel && (
                      <p className="mt-1 text-[0.75rem] text-soft">
                        Answer: <span className="font-medium text-ink">{correctLabel}</span>
                      </p>
                    )}
                    {q.explanation && (
                      <p className="mt-1 text-[0.75rem] leading-relaxed text-muted-ink">
                        {q.explanation}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  if (!current) return null

  const value = answers[current.id]
  const isChecked = Boolean(checked[current.id])
  const isCorrect = evaluate(current, value)
  const canCheck =
    current.type === 'mcq' ? typeof value === 'number' : String(value || '').trim().length > 0

  return (
    <div className="flex h-full flex-col">
      {/* Progress */}
      <div className="border-b border-[hsl(var(--ink))]/[0.08] px-4 py-2.5">
        <div className="flex items-center justify-between text-[0.75rem] text-soft">
          <span className="font-mono tabular-nums">
            Question {cursor + 1} / {activeQuestions.length}
          </span>
          {artifact.topic && <span className="truncate text-muted-ink">{artifact.topic}</span>}
        </div>
        <div className="mt-2 flex gap-1">
          {activeQuestions.map((q, idx) => {
            const done = Boolean(checked[q.id])
            const ok = done && evaluate(q, answers[q.id])
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCursor(idx)}
                aria-label={`Question ${idx + 1}`}
                className={cn(
                  'h-1.5 flex-1 rounded-full transition-colors',
                  idx === cursor
                    ? 'bg-[hsl(var(--accent))]'
                    : done
                      ? ok
                        ? 'bg-emerald-500/70'
                        : 'bg-[hsl(var(--danger))]/70'
                      : 'bg-[hsl(var(--ink))]/[0.1]'
                )}
              />
            )
          })}
        </div>
      </div>

      {/* Question Body */}
      <div className="overlay-scroll flex-1 overflow-y-auto p-4 md:p-6">
        <h3 className="text-[1.0625rem] font-medium leading-snug text-ink">{current.prompt}</h3>

        {current.type === 'mcq' ? (
          <div className="mt-4 space-y-2">
            {current.options.map((opt, oi) => {
              const selected = value === oi
              const right = oi === current.correctIndex
              return (
                <button
                  key={oi}
                  type="button"
                  disabled={isChecked}
                  onClick={() => setAnswers((a) => ({ ...a, [current.id]: oi }))}
                  className={cn(
                    'flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-[0.9375rem] transition-colors duration-150',
                    isChecked
                      ? right
                        ? 'border-emerald-500/50 bg-emerald-500/10 text-ink'
                        : selected
                          ? 'border-[hsl(var(--danger))]/50 bg-[hsl(var(--danger))]/10 text-ink'
                          : 'border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--card))] text-muted-ink'
                      : selected
                        ? 'border-[hsl(var(--accent))] bg-[hsl(var(--accent))]/10 text-ink'
                        : 'border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] text-ink hover:border-[hsl(var(--ink))]/22 hover:bg-[hsl(var(--surface-2))]'
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-[0.75rem] font-medium',
                      selected
                        ? 'bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]'
                        : 'bg-[hsl(var(--surface-2))] text-soft'
                    )}
                  >
                    {LETTERS[oi] || oi + 1}
                  </span>
                  <span className="flex-1 leading-relaxed">{opt}</span>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="mt-4">
            <input
              type="text"
              value={typeof value === 'string' ? value : ''}
              disabled={isChecked}
              onChange={(e) => setAnswers((a) => ({ ...a, [current.id]: e.target.value }))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && canCheck && !isChecked) {
                  setChecked((c) => ({ ...c, [current.id]: true }))
                }
              }}
              placeholder="Type your answer…"
              className="w-full rounded-xl border border-[hsl(var(--ink))]/[0.14] bg-[hsl(var(--surface-2))] px-3.5 py-2.5 text-[0.9375rem] text-ink outline-none focus:border-[hsl(var(--accent))]"
            />
          </div>
        )}

        {current.hint && !isChecked && (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setHintsOpen((h) => ({ ...h, [current.id]: !h[current.id] }))}
              className="inline-flex items-center gap-1.5 text-[0.75rem] text-soft hover:text-ink"
            >
              <HelpCircle className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{hintsOpen[current.id] ? 'Hide hint' : 'Need a hint?'}</span>
            </button>
            {hintsOpen[current.id] && (
              <p className="mt-2 rounded-lg border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))] p-3 text-[0.8125rem] text-soft">
                {current.hint}
              </p>
            )}
          </div>
        )}

        {isChecked && (
          <div
            className={cn(
              'mt-4 rounded-xl border p-3.5',
              isCorrect
                ? 'border-emerald-500/35 bg-emerald-500/[0.08]'
                : 'border-[hsl(var(--danger))]/35 bg-[hsl(var(--danger))]/[0.07]'
            )}
          >
            <p className="text-[0.8125rem] font-semibold text-ink">
              {isCorrect ? 'Correct!' : 'Not quite'}
            </p>
            {!isCorrect && current.type === 'short' && current.acceptableAnswers?.length > 0 && (
              <p className="mt-1 text-[0.8125rem] text-soft">
                Expected: <span className="font-medium text-ink">{current.acceptableAnswers[0]}</span>
              </p>
            )}
            {current.explanation && (
              <p className="mt-1 text-[0.8125rem] leading-relaxed text-soft">
                {current.explanation}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-between gap-2 border-t border-[hsl(var(--ink))]/[0.08] px-4 py-2.5">
        <button
          type="button"
          disabled={cursor === 0}
          onClick={() => setCursor((c) => Math.max(0, c - 1))}
          className="h-8 rounded-md px-2.5 text-[0.8125rem] text-soft transition-colors hover:text-ink disabled:opacity-40"
        >
          Back
        </button>

        {!isChecked ? (
          <button
            type="button"
            disabled={!canCheck}
            onClick={() => setChecked((c) => ({ ...c, [current.id]: true }))}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[hsl(var(--accent))] px-3.5 text-[0.8125rem] font-medium text-[hsl(var(--accent-foreground))] transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            <span>Check answer</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              if (cursor < activeQuestions.length - 1) {
                setCursor((c) => c + 1)
              } else {
                setFinished(true)
              }
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[hsl(var(--accent))] px-3.5 text-[0.8125rem] font-medium text-[hsl(var(--accent-foreground))] transition-opacity hover:opacity-90"
          >
            <span>{cursor < activeQuestions.length - 1 ? 'Next question' : 'See results'}</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
          </button>
        )}
      </div>
    </div>
  )
}

export default QuizRunnerView
