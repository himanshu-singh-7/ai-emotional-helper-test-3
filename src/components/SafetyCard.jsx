import React from 'react'
import { motion } from 'framer-motion'
import { LifeBuoy, Phone, ArrowUpRight } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore.ts'
import { HELPLINES } from '@/lib/safety.ts'

export function SafetyCard() {
  const acknowledge = useAppStore((s) => s.acknowledgeSafety)

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      role="region"
      aria-label="Support options"
      className="mx-auto w-full max-w-chat px-3 md:px-6"
    >
      <div className="overflow-hidden rounded-2xl border border-[hsl(var(--lamp))]/35 bg-[hsl(var(--card))]/[0.92] shadow-lift backdrop-blur-xl">
        <div className="flex gap-3 p-4 sm:p-5">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[hsl(var(--lamp))]/15 text-[hsl(var(--lamp))]">
            <LifeBuoy className="h-[1.125rem] w-[1.125rem]" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-serif text-xl leading-snug tracking-tight text-ink">
              What you said matters.
            </p>
            <p className="mt-1 text-[0.82rem] leading-relaxed text-soft">
              You do not have to hold this alone. If you might act on these thoughts, reach a real
              person now. You deserve someone on the line with you.
            </p>

            <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
              {HELPLINES.map((line) => {
                const isLink = Boolean(line.href)
                const Tag = isLink ? 'a' : 'div'
                return (
                  <Tag
                    key={line.label}
                    {...(isLink
                      ? {
                          href: line.href,
                          target: line.href.startsWith('http') ? '_blank' : undefined,
                          rel: 'noreferrer',
                        }
                      : {})}
                    className="group flex items-center gap-2.5 rounded-xl border border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--background))]/40 px-3 py-2 transition-colors hover:border-[hsl(var(--lamp))]/40 hover:bg-[hsl(var(--lamp))]/[0.07]"
                  >
                    <span className="text-[hsl(var(--lamp))]">
                      {line.href?.startsWith('http') ? (
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      ) : (
                        <Phone className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[0.78rem] font-medium text-ink">
                        {line.label}
                      </span>
                      <span className="block truncate text-[0.66rem] text-soft">
                        {line.region} · {line.detail}
                      </span>
                    </span>
                  </Tag>
                )
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={acknowledge}
                className="rounded-full bg-[hsl(var(--ink))]/[0.08] px-3 py-1.5 text-[0.72rem] font-medium text-ink transition-colors hover:bg-[hsl(var(--ink))]/[0.12]"
              >
                I’m safe for now
              </button>
              <span className="text-[0.68rem] text-soft">
                This card hides, but the helplines stay in the menu.
              </span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default SafetyCard
