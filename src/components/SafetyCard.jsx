import React from 'react'
import { motion } from 'framer-motion'
import { LifeBuoy, Phone, ArrowUpRight } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore.ts'
import { HELPLINES } from '@/lib/safety.ts'
import { EASE_OUT } from '@/lib/motion.ts'

export function SafetyCard() {
  const acknowledge = useAppStore((s) => s.acknowledgeSafety)

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE_OUT }}
      role="region"
      aria-label="Support options"
      className="mx-auto w-full max-w-chat px-4 md:px-6"
    >
      <div className="overflow-hidden rounded-xl border border-[hsl(var(--lamp))]/35 bg-[hsl(var(--card))] shadow-lift">
        <div className="flex gap-3 p-4 sm:p-5">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[hsl(var(--lamp))]/15 text-[hsl(var(--lamp))]">
            <LifeBuoy className="h-4 w-4" strokeWidth={1.5} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[1rem] font-semibold leading-snug text-ink">
              What you said matters
            </p>
            <p className="mt-1 text-[0.8125rem] leading-relaxed text-soft">
              You do not have to hold this alone. If you might act on these thoughts, reach a real
              person now.
            </p>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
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
                    className="group flex items-center gap-2.5 rounded-lg border border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--surface-2))] px-3 py-2 transition-colors duration-150 hover:border-[hsl(var(--lamp))]/45"
                  >
                    <span className="shrink-0 text-[hsl(var(--lamp))]">
                      {line.href?.startsWith('http') ? (
                        <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} />
                      ) : (
                        <Phone className="h-4 w-4" strokeWidth={1.5} />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[0.8125rem] font-medium text-ink">
                        {line.label}
                      </span>
                      <span className="block truncate text-[0.75rem] text-muted-ink">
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
                className="h-8 rounded-md bg-[hsl(var(--ink))]/[0.08] px-3 text-[0.75rem] font-medium text-ink transition-colors duration-150 hover:bg-[hsl(var(--ink))]/[0.14]"
              >
                I’m safe for now
              </button>
              <span className="text-[0.75rem] text-muted-ink">
                Helplines stay available in the sidebar and menu
              </span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default SafetyCard
