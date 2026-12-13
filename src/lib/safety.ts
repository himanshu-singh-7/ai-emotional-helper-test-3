const CRISIS_PATTERNS: RegExp[] = [
  /\b(kill|killing)\s+(myself|me)\b/i,
  /\bend(ing)?\s+(my|it)\s*(life|all)?\b/i,
  /\bsuicid(e|al|ality)\b/i,
  /\bwant\s+to\s+die\b/i,
  /\bwanna\s+die\b/i,
  /\bdon'?t\s+want\s+to\s+(be\s+here|live|exist)\b/i,
  /\bbetter\s+off\s+dead\b/i,
  /\bno\s+(reason|point)\s+(to|in)\s+(live|living|going on)\b/i,
  /\b(cut|cutting|hurt|hurting)\s+(myself|me)\b/i,
  /\bself[-\s]?harm\b/i,
  /\boverdos(e|ing)\b/i,
  /\bcan'?t\s+go\s+on\b/i,
  /\bnot\s+worth\s+living\b/i,
]

const SEVERE_PATTERNS: RegExp[] = [
  /\b(tonight|right now|today|already)\b.*\b(kill|die|end it|overdose|pills|bridge|roof)\b/i,
  /\b(plan|planned|planning)\s+to\s+(die|kill|end)\b/i,
  /\bi\s+have\s+(a\s+)?(plan|pills|rope|knife)\b/i,
  /\bgoodbye\s+(for good|forever)\b/i,
]

export interface CrisisSignal {
  detected: boolean
  severe: boolean
}

export function detectCrisis(text: string): CrisisSignal {
  const detected = CRISIS_PATTERNS.some((pattern) => pattern.test(text))
  const severe = detected && SEVERE_PATTERNS.some((pattern) => pattern.test(text))
  return { detected, severe }
}

export const HELPLINES = [
  {
    region: 'US & Canada',
    label: 'Call or text 988',
    href: 'tel:988',
    detail: 'Suicide & Crisis Lifeline, 24/7',
  },
  {
    region: 'UK',
    label: 'Call 116 123',
    href: 'tel:116123',
    detail: 'Samaritans, free, 24/7',
  },
  {
    region: 'Anywhere',
    label: 'findahelpline.com',
    href: 'https://findahelpline.com',
    detail: 'Free helplines in 130+ countries',
  },
  {
    region: 'Immediate danger',
    label: 'Call your local emergency number',
    href: null,
    detail: 'US 911 · UK 999 · EU 112',
  },
]
