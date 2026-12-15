import React from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { EASE_OUT } from '@/lib/motion.ts'

/**
 * PresenceMark — three concentric rings representing steady attention.
 * Static in high-frequency rows; draws smoothly when `animateOnMount` or `alive` is set.
 */
export function PresenceMark({
  size = 28,
  className,
  animateOnMount = false,
  alive = false,
}) {
  return (
    <span
      className={cn('relative inline-flex shrink-0 items-center justify-center', className)}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 40" width={size} height={size} fill="none">
        <circle cx="20" cy="20" r="17" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.5" />
        <motion.circle
          cx="20"
          cy="20"
          r="12"
          stroke="currentColor"
          strokeOpacity="0.36"
          strokeDasharray="1.2 3.2"
          strokeLinecap="round"
          strokeWidth="1.5"
          animate={alive ? { rotate: 360 } : undefined}
          transition={
            alive ? { duration: 28, repeat: Infinity, ease: 'linear' } : undefined
          }
          style={{ transformOrigin: '20px 20px' }}
        />
        <motion.path
          d="M20 29c4.97 0 9-4.03 9-9s-4.03-9-9-9"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          initial={animateOnMount ? { pathLength: 0, opacity: 0.4 } : false}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.65, ease: EASE_OUT }}
        />
        <motion.circle
          cx="20"
          cy="20"
          r="2.75"
          fill="currentColor"
          animate={alive ? { scale: [1, 1.18, 1], opacity: [0.85, 1, 0.85] } : undefined}
          transition={
            alive ? { duration: 3.2, repeat: Infinity, ease: 'easeInOut' } : undefined
          }
          style={{ transformOrigin: '20px 20px' }}
        />
      </svg>
    </span>
  )
}

export function Brand({ compact = false, animateMark = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="text-[hsl(var(--accent))]">
        <PresenceMark size={28} animateOnMount={animateMark} />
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
