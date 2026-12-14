import type { Mood } from '@/store/useAppStore.ts'

export interface MoodOption {
  value: Mood
  label: string
  hint: string
  icon: 'leaf' | 'wind' | 'cloud' | 'flame' | 'sun' | 'waves' | 'dot'
  a: string
  b: string
  c: string
}

export const MOODS: MoodOption[] = [
  {
    value: 'calm',
    label: 'Calm',
    hint: 'settled',
    icon: 'leaf',
    a: '212 78% 58%',
    b: '196 76% 60%',
    c: '226 60% 66%',
  },
  {
    value: 'anxious',
    label: 'Anxious',
    hint: 'wound up',
    icon: 'wind',
    a: '36 56% 58%',
    b: '24 44% 56%',
    c: '60 40% 58%',
  },
  {
    value: 'low',
    label: 'Low',
    hint: 'heavy',
    icon: 'cloud',
    a: '214 30% 58%',
    b: '232 26% 62%',
    c: '196 24% 60%',
  },
  {
    value: 'angry',
    label: 'Angry',
    hint: 'hot',
    icon: 'flame',
    a: '10 52% 58%',
    b: '356 42% 56%',
    c: '28 46% 56%',
  },
  {
    value: 'hopeful',
    label: 'Hopeful',
    hint: 'lighter',
    icon: 'sun',
    a: '202 82% 62%',
    b: '44 72% 64%',
    c: '218 70% 68%',
  },
  {
    value: 'overwhelmed',
    label: 'Overwhelmed',
    hint: 'too much',
    icon: 'waves',
    a: '256 30% 64%',
    b: '286 24% 60%',
    c: '226 34% 58%',
  },
  {
    value: 'okay',
    label: 'Okay',
    hint: 'neutral',
    icon: 'dot',
    a: '214 48% 58%',
    b: '198 44% 62%',
    c: '224 38% 64%',
  },
]

export function moodConfig(mood: Mood | null | undefined) {
  return MOODS.find((m) => m.value === mood) ?? null
}

export function moodFieldVars(mood: Mood | null | undefined): Record<string, string> {
  const config = moodConfig(mood)
  if (!config) {
    return {
      '--mood-a': '212 82% 58%',
      '--mood-b': '196 76% 62%',
      '--mood-c': '226 62% 68%',
    }
  }
  return { '--mood-a': config.a, '--mood-b': config.b, '--mood-c': config.c }
}
