import React from 'react'
import { ArrowRight, CheckCircle2, RotateCcw } from 'lucide-react'
import { PresenceMark } from '@/components/Brand.jsx'
import { cn } from '@/lib/utils'

const QUESTION_BANK = {
  mixed: [
    {
      q: 'Which technique cuts study burnout by working in 25-minute focused sprints with 5-minute breaks?',
      options: ['Feynman Method', 'Pomodoro Technique', 'Cornell Notes', 'Leitner System'],
      answer: 1,
      fact: 'Short, timed breaks keep your working memory from saturating before exams.',
    },
    {
      q: 'What planet rotates on its side at roughly 98 degrees compared to its orbit?',
      options: ['Neptune', 'Venus', 'Uranus', 'Saturn'],
      answer: 2,
      fact: 'Uranus practically rolls around the Sun, giving it 42-year-long seasons.',
    },
    {
      q: 'In computer science, what is the time complexity of binary search on a sorted array?',
      options: ['O(1)', 'O(n)', 'O(log n)', 'O(n log n)'],
      answer: 2,
      fact: 'Cutting the search space in half each step means 1 million items take at most 20 checks.',
    },
    {
      q: 'Which chemical element has the symbol "Au" on the periodic table?',
      options: ['Silver', 'Gold', 'Argon', 'Aluminum'],
      answer: 1,
      fact: 'It comes from the Latin word "aurum", meaning shining dawn.',
    },
    {
      q: 'What is the only mammal capable of true sustained flight?',
      options: ['Flying squirrel', 'Sugar glider', 'Bat', 'Colugo'],
      answer: 2,
      fact: 'Other gliding mammals parachute—bats actually flap wings made of elongated finger bones.',
    },
  ],
  science: [
    {
      q: 'About how long does light from the Sun take to reach Earth?',
      options: ['8 seconds', '8 minutes', '8 hours', '8 days'],
      answer: 1,
      fact: 'Roughly 8 minutes and 20 seconds—so we always see the Sun slightly in the past.',
    },
    {
      q: 'Which part of the human brain is most involved in consolidating short-term memories into long-term ones during sleep?',
      options: ['Cerebellum', 'Hippocampus', 'Brainstem', 'Optic chiasm'],
      answer: 1,
      fact: 'That is why sleeping after studying locks in more material than pulling an all-nighter.',
    },
    {
      q: 'What does HTTP status code 429 mean?',
      options: ['Page not found', 'Too many requests', 'Server timeout', 'Unauthorized'],
      answer: 1,
      fact: 'It means an API is politely asking clients to slow down (rate limiting).',
    },
    {
      q: 'Which blood type is known as the universal red-cell donor?',
      options: ['AB positive', 'O negative', 'O positive', 'A negative'],
      answer: 1,
      fact: 'O negative red blood cells lack A, B, and Rh antigens, making them safe in emergencies.',
    },
    {
      q: 'What force keeps the Moon in orbit around the Earth?',
      options: ['Magnetism', 'Gravity', 'Nuclear force', 'Solar wind'],
      answer: 1,
      fact: 'The Moon is essentially falling toward Earth while moving sideways fast enough to keep missing it.',
    },
  ],
  logic: [
    {
      q: 'If 5 machines take 5 minutes to make 5 widgets, how long do 100 machines take to make 100 widgets?',
      options: ['100 minutes', '20 minutes', '5 minutes', '1 minute'],
      answer: 2,
      fact: 'Each machine makes 1 widget in 5 minutes—so 100 machines working together still take 5 minutes.',
    },
    {
      q: 'A bat and a ball cost $1.10 together. The bat costs $1.00 more than the ball. How much does the ball cost?',
      options: ['$0.10', '$0.05', '$0.15', '$0.01'],
      answer: 1,
      fact: 'If the ball is $0.05, the bat is $1.05 ($1.00 more), totaling $1.10.',
    },
    {
      q: 'What comes next in the sequence: 2, 6, 12, 20, 30, __?',
      options: ['36', '40', '42', '44'],
      answer: 2,
      fact: 'The differences increase by 2 each time (+4, +6, +8, +10, +12 = 42).',
    },
    {
      q: 'Which word is always spelled incorrectly in every English dictionary?',
      options: ['Necessary', 'Incorrectly', 'Separate', 'Rhythm'],
      answer: 1,
      fact: 'A classic wordplay riddle: "incorrectly" is literally spelled i-n-c-o-r-r-e-c-t-l-y.',
    },
    {
      q: 'You pass the person in 2nd place in a race. What place are you in now?',
      options: ['1st place', '2nd place', '3rd place', 'Last place'],
      answer: 1,
      fact: 'You took their spot—you still haven’t passed 1st place yet.',
    },
  ],
}

const TOPICS = [
  { id: 'mixed', label: 'Mixed Break' },
  { id: 'science', label: 'Science & Tech' },
  { id: 'logic', label: 'Logic & Riddles' },
]

export function QuizGame({ onWin }) {
  const [topic, setTopic] = React.useState('mixed')
  const [index, setIndex] = React.useState(0)
  const [picked, setPicked] = React.useState(null)
  const [aiChoice, setAiChoice] = React.useState(null)
  const [youScore, setYouScore] = React.useState(0)
  const [ocitaScore, setOcitaScore] = React.useState(0)
  const recordedWinRef = React.useRef(false)

  const questions = QUESTION_BANK[topic]
  const finished = index >= questions.length
  const current = questions[index]

  const startTopic = (nextTopic) => {
    setTopic(nextTopic)
    setIndex(0)
    setPicked(null)
    setAiChoice(null)
    setYouScore(0)
    setOcitaScore(0)
    recordedWinRef.current = false
  }

  const choose = (optionIndex) => {
    if (picked !== null || finished) return
    // Ocita gets ~70% right so the friendly duel feels balanced and fun
    const aiGetsRight = Math.random() < 0.7
    const wrongChoices = [0, 1, 2, 3].filter((i) => i !== current.answer)
    const aiPick = aiGetsRight
      ? current.answer
      : wrongChoices[Math.floor(Math.random() * wrongChoices.length)]

    setPicked(optionIndex)
    setAiChoice(aiPick)

    const nextYou = youScore + (optionIndex === current.answer ? 1 : 0)
    const nextOcita = ocitaScore + (aiPick === current.answer ? 1 : 0)
    setYouScore(nextYou)
    setOcitaScore(nextOcita)

    if (index === questions.length - 1 && nextYou >= nextOcita && !recordedWinRef.current) {
      recordedWinRef.current = true
      onWin?.()
    }
  }

  const next = () => {
    setPicked(null)
    setAiChoice(null)
    setIndex((i) => i + 1)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1 rounded-lg border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))] p-1">
          {TOPICS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => startTopic(t.id)}
              className={cn(
                'h-7 rounded-sm px-2.5 text-[0.75rem] font-medium transition-colors duration-150',
                topic === t.id
                  ? 'bg-[hsl(var(--card))] text-ink shadow-soft'
                  : 'text-soft hover:text-ink'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="font-mono text-[0.75rem] tabular-nums text-soft">
          You <span className="font-medium text-ink">{youScore}</span> · Ocita{' '}
          <span className="font-medium text-[hsl(var(--accent))]">{ocitaScore}</span>
        </div>
      </div>

      {finished ? (
        <div className="rounded-xl border border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--surface-2))] p-6 text-center">
          <CheckCircle2 className="mx-auto h-7 w-7 text-[hsl(var(--accent))]" strokeWidth={1.5} />
          <h3 className="mt-3 text-[1.125rem] font-semibold text-ink">
            {youScore > ocitaScore
              ? 'You took the match'
              : youScore === ocitaScore
                ? 'Friendly tie'
                : 'Ocita edged ahead'}
          </h3>
          <p className="mt-1.5 text-[0.8125rem] text-soft">
            Final score: You {youScore}/{questions.length} · Ocita {ocitaScore}/{questions.length}.{' '}
            {youScore >= ocitaScore
              ? 'Nice mental warm-up.'
              : 'Good warm-up either way. Want to try another category?'}
          </p>
          <button
            type="button"
            onClick={() => startTopic(topic)}
            className="press-scale mt-4 inline-flex h-9 items-center gap-2 rounded-md bg-[hsl(var(--accent))] px-3.5 text-[0.8125rem] font-medium text-[hsl(var(--accent-foreground))] shadow-inset"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
            <span>Play again</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-xl border border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--surface-2))] p-4">
            <p className="font-mono text-[0.75rem] tabular-nums text-muted-ink">
              Question {index + 1} of {questions.length}
            </p>
            <p className="mt-1.5 text-[0.9375rem] font-medium leading-relaxed text-ink">
              {current.q}
            </p>
          </div>

          <div className="grid gap-2">
            {current.options.map((opt, idx) => {
              const revealed = picked !== null
              const isCorrect = idx === current.answer
              const isPicked = idx === picked
              const isAiPicked = idx === aiChoice

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={revealed}
                  onClick={() => choose(idx)}
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left text-[0.8125rem] transition-colors duration-150',
                    !revealed &&
                      'border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] text-ink hover:border-[hsl(var(--accent))]/45 hover:bg-[hsl(var(--surface-2))]',
                    revealed &&
                      isCorrect &&
                      'border-[hsl(var(--accent))] bg-[hsl(var(--accent))]/[0.14] text-ink',
                    revealed &&
                      isPicked &&
                      !isCorrect &&
                      'border-[hsl(var(--danger))]/45 bg-[hsl(var(--danger))]/10 text-ink',
                    revealed &&
                      !isPicked &&
                      !isCorrect &&
                      'border-[hsl(var(--ink))]/[0.06] bg-[hsl(var(--card))]/50 text-muted-ink'
                  )}
                >
                  <span>{opt}</span>
                  {revealed && isAiPicked && (
                    <span className="shrink-0 rounded-sm bg-[hsl(var(--ink))]/[0.08] px-2 py-0.5 text-[0.75rem] text-soft">
                      Ocita’s pick
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {picked !== null && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))] px-3.5 py-2.5">
              <div className="flex items-start gap-2.5">
                <PresenceMark size={18} className="mt-0.5 text-[hsl(var(--accent))]" />
                <p className="text-[0.8125rem] leading-relaxed text-soft">{current.fact}</p>
              </div>
              <button
                type="button"
                onClick={next}
                className="press-scale inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-[hsl(var(--accent))] px-3 text-[0.75rem] font-medium text-[hsl(var(--accent-foreground))] shadow-inset"
              >
                <span>{index === questions.length - 1 ? 'Results' : 'Next'}</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default QuizGame
