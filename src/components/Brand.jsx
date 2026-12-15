import React from 'react'
import { cn } from '@/lib/utils'

/**
 * PresenceMark — three concentric rings representing steady attention.
 * Static in chrome; calm geometric signature for Ocita.
 */
export function PresenceMark({ size = 28, className }) {
  return (
    <span
      className={cn('relative inline-flex shrink-0 items-center justify-center', className)}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 40" width={size} height={size} fill="none">
        <circle cx="20" cy="20" r="17" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.5" />
        <circle
          cx="20"
          cy="20"
          r="12"
          stroke="currentColor"
          strokeOpacity="0.34"
          strokeDasharray="1.2 3.2"
          strokeLinecap="round"
          strokeWidth="1.5"
        />
        <path
          d="M20 29c4.97 0 9-4.03 9-9s-4.03-9-9-9"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle cx="20" cy="20" r="2.75" fill="currentColor" />
      </svg>
    </span>
  )
}

export function Brand({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="text-[hsl(var(--accent))]">
        <PresenceMark size={28} />
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-sans text-[1.0625rem] font-semibold tracking-[-0.01em] text-ink">
            Ocita
          </span>
          <span className="mt-1 text-[0.75rem] text-muted-ink">Quiet room for students</span>
        </span>
      )}
    </div>
  )
}

export default Brand
