export interface CrisisSignal {
  detected: boolean
  severe: boolean
}

export interface HelplineItem {
  region: string
  label: string
  href: string | null
  detail: string
}

export const CRISIS_PATTERNS: RegExp[]
export const SEVERE_PATTERNS: RegExp[]
export const HELPLINES: HelplineItem[]

export function detectCrisis(text: string): CrisisSignal
export function detectCrisisFromTurn(
  messages: Array<{ role?: string; content?: unknown }>,
  attachments?: Array<{ text?: string }>
): CrisisSignal
