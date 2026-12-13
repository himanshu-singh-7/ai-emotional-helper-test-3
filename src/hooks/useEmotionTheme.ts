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
    a: '148 34% 52%',
    b: '182 30% 56%',
    c: '90 30% 56%',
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
    a: '44 60% 58%',
    b: '82 36% 56%',
    c: '20 44% 60%',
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
    a: '168 18% 52%',
    b: '190 16% 56%',
    c: '140 14% 54%',
  },
]

export function moodConfig(mood: Mood | null | undefined) {
  return MOODS.find((m) => m.value === mood) ?? null
}

export function moodFieldVars(mood: Mood | null | undefined): Record<string, string> {
  const config = moodConfig(mood)
  if (!config) {
    return {
      '--mood-a': '148 32% 60%',
      '--mood-b': '190 26% 62%',
      '--mood-c': '36 46% 64%',
    }
  }
  return { '--mood-a': config.a, '--mood-b': config.b, '--mood-c': config.c }
}
