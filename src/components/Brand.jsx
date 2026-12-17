import React from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { EASE_OUT } from '@/lib/motion.ts'

/**
 * PresenceMark — Ocita's "Quiet Alcove" mark: an architectural window arch
 * framing a calm warm lantern point. Crisp from 16px favicon to 48px auth hero.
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
      <svg viewBox="0 0 36 36" width={size} height={size} fill="none">
        <rect
          x="2"
          y="2"
          width="32"
          height="32"
          rx="9"
          stroke="currentColor"
          strokeOpacity="0.2"
          strokeWidth="1.5"
        />
        <motion.path
          d="M10.5 26.5V16.5C10.5 12.358 13.858 9 18 9C22.142 9 25.5 12.358 25.5 16.5V26.5"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          initial={animateOnMount ? { pathLength: 0.2, opacity: 0.5 } : false}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.65, ease: EASE_OUT }}
        />
        <path
          d="M14 26.5V17.5C14 15.291 15.791 13.5 18 13.5C20.209 13.5 22 15.291 22 17.5V26.5"
          stroke="currentColor"
          strokeOpacity="0.42"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M9 26.5H27"
          stroke="currentColor"
          strokeOpacity="0.32"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <motion.circle
          cx="18"
          cy="18.2"
          r="2.35"
          fill="hsl(var(--lamp, 34 78% 64%))"
          animate={alive ? { scale: [1, 1.2, 1], opacity: [0.85, 1, 0.85] } : undefined}
          transition={
            alive ? { duration: 3.2, repeat: Infinity, ease: 'easeInOut' } : undefined
          }
          style={{ transformOrigin: '18px 18.2px' }}
        />
      </svg>
    </span>
  )
}

export function Brand({ compact = false, animateMark = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="text-[hsl(var(--accent))]">
        <PresenceMark size={30} animateOnMount={animateMark} />
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-sans text-[1.0625rem] font-semibold tracking-[-0.015em] text-ink">
            Ocita
          </span>
          <span className="mt-0.5 hidden text-[0.75rem] text-muted-ink sm:block">
            Quiet room for students
          </span>
        </span>
      )}
    </div>
  )
}

export default Brand
