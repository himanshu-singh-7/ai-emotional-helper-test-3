import React from 'react'
import { cn } from '@/lib/utils'

/**
 * PresenceMark — three rings that open like a breath.
 * The one memorable mark in the product: calm, alive, not corporate.
 */
export function PresenceMark({ size = 32, className, animated = true }) {
  return (
    <span
      className={cn('relative inline-flex shrink-0 items-center justify-center', className)}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 40" width={size} height={size} fill="none">
        <circle cx="20" cy="20" r="17.5" stroke="currentColor" strokeOpacity="0.16" />
        <circle
          cx="20"
          cy="20"
          r="12.5"
          stroke="currentColor"
          strokeOpacity="0.34"
          strokeDasharray="1 3.4"
          strokeLinecap="round"
          className={animated ? 'breathe' : undefined}
          style={{ transformOrigin: '20px 20px' }}
        />
        <path
          d="M20 30c5.523 0 10-4.477 10-10S25.523 10 20 10"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.9"
        />
        <circle cx="20" cy="20" r="3" fill="currentColor" />
      </svg>
    </span>
  )
}

export function Brand({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="text-[hsl(var(--accent))]">
        <PresenceMark size={30} />
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-serif text-[1.45rem] tracking-tight text-ink">Ocita</span>
          <span className="mt-0.5 text-[0.68rem] text-soft">a quiet room for your head</span>
        </span>
      )}
    </div>
  )
}

export default Brand
