import React from 'react'
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import { ArrowRight, ArrowUpRight, LifeBuoy, Phone, ShieldCheck, SlidersHorizontal, Wind } from 'lucide-react'
import { Brand, PresenceMark } from '@/components/Brand.jsx'
import { HeroAppPreview, InteractiveChatShowcase } from '@/components/LandingChatPreview.jsx'
import { ThemeToggle } from '@/components/ThemeToggle.jsx'
import { useAppStore } from '@/store/useAppStore.ts'
import { EASE_OUT, SPRING_TILT, VIEWPORT_REVEAL } from '@/lib/motion.ts'

const HOW_PILLARS = [
  {
    Icon: SlidersHorizontal,
    title: 'Paced to your mood',
    copy: 'Choose Slow, Steady, or Quick pacing, switch reply length to Brief, or turn on Focus mode to hide sidebar history and older turns.',
  },
  {
    Icon: Wind,
    title: '4-7-8 breathing & 5-4-3-2-1 grounding',
    copy: 'Open a calm breath reset or sensory grounding walkthrough anytime from the header or straight from a reply.',
  },
  {
    Icon: ShieldCheck,
    title: 'Private student account & memory',
    copy: 'Log in or create a free student account so Ocita remembers your name and courses across chats—and delete individual notes anytime.',
  },
]

function LanternObject({ disabled, isNight }) {
  const ref = React.useRef(null)
  const rx = useMotionValue(0)
  const ry = useMotionValue(0)
  const smoothRx = useSpring(rx, SPRING_TILT)
  const smoothRy = useSpring(ry, SPRING_TILT)

  const handleMove = (e) => {
    if (disabled) return
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    rx.set(Math.max(-6, Math.min(6, -ny * 10)))
    ry.set(Math.max(-6, Math.min(6, nx * 10)))
  }

  const reset = () => {
    rx.set(0)
    ry.set(0)
  }

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={reset}
      initial={{ opacity: 0, y: 12, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={VIEWPORT_REVEAL}
      transition={{ duration: 0.45, ease: EASE_OUT }}
      className="relative mx-auto w-full max-w-[380px] [perspective:900px] lg:max-w-none"
    >
      <motion.div
        style={
          disabled
            ? undefined
            : {
                rotateX: smoothRx,
                rotateY: smoothRy,
                transformStyle: 'preserve-3d',
              }
        }
      >
        <img
          src={isNight ? '/assets/calm-lantern.jpg' : '/assets/calm-lantern-morning.jpg'}
          alt="3D frosted glass bedside lantern beside two smooth river stones"
          width={1024}
          height={1024}
          className="aspect-square w-full object-contain"
          style={{
            maskImage: 'radial-gradient(closest-side, #000 72%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(closest-side, #000 72%, transparent 100%)',
          }}
        />
      </motion.div>
    </motion.div>
  )
}

export function LandingPage({ onEnterChat, onOpenAuth }) {
  const user = useAppStore((s) => s.user)
  const theme = useAppStore((s) => s.prefs.theme)
  const reduceMotion = useAppStore((s) => s.prefs.reduceMotion)
  const osReduce = useReducedMotion()
  const motionDisabled = reduceMotion || osReduce
  const isNight = theme === 'night'

  const { scrollYProgress } = useScroll()
  const progressScale = useSpring(scrollYProgress, { stiffness: 160, damping: 28, restDelta: 0.001 })
  const heroBgY = useTransform(scrollYProgress, [0, 0.35], [0, 44])

  return (
    <div className="min-h-screen bg-white text-[#151c28] transition-colors duration-300 selection:bg-[#2563eb]/20 dark:bg-[#0b0e14] dark:text-[#eef2f7] dark:selection:bg-[#6ba8ea]/25">
      {/* Top navigation + razor-thin scroll hairline */}
      <header className="sticky top-0 z-30 border-b border-[hsl(var(--ink))]/[0.08] bg-white/90 backdrop-blur-md transition-colors duration-300 dark:border-white/[0.08] dark:bg-[#0b0e14]/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 md:px-8">
          <a href="#top" className="focus-visible:outline-none">
            <Brand animateMark={!motionDisabled} />
          </a>

          <nav
            className="hidden items-center gap-7 text-[0.8125rem] text-[#526075] dark:text-[#9aa5b8] md:flex"
            aria-label="Primary"
          >
            <a
              href="#chats"
              className="transition-colors duration-150 hover:text-[#151c28] dark:hover:text-[#eef2f7]"
            >
              Real chats
            </a>
            <a
              href="#how"
              className="transition-colors duration-150 hover:text-[#151c28] dark:hover:text-[#eef2f7]"
            >
              How it works
            </a>
            <a
              href="#safety"
              className="transition-colors duration-150 hover:text-[#151c28] dark:hover:text-[#eef2f7]"
            >
              Safety
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            {!user && (
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="hidden h-9 rounded-md px-3 text-[0.8125rem] text-[#526075] transition-colors duration-150 hover:text-[#151c28] dark:text-[#9aa5b8] dark:hover:text-[#eef2f7] sm:inline-flex sm:items-center"
              >
                Log in
              </button>
            )}
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => onEnterChat('')}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#151c28] px-3.5 text-[0.8125rem] font-medium text-white transition-opacity duration-150 hover:opacity-90 dark:bg-[#eef2f7] dark:text-[#0b0e14]"
            >
              <span>{user ? 'Open Ocita' : 'Sign up & talk'}</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </motion.button>
          </div>
        </div>
        <motion.div
          className="h-[1.5px] w-full origin-left bg-[#2563eb]/75 dark:bg-[#6ba8ea]/70"
          style={{ scaleX: motionDisabled ? 0 : progressScale }}
          aria-hidden="true"
        />
      </header>

      <main id="top">
        {/* Hero with 3D diorama scene + real coded product rising from below */}
        <section className="relative overflow-hidden border-b border-[hsl(var(--ink))]/[0.08] dark:border-white/[0.08]">
          {isNight ? (
            <motion.div
              style={motionDisabled ? undefined : { y: heroBgY }}
              className="pointer-events-none absolute inset-x-0 top-0 h-[580px] lg:h-[660px]"
              aria-hidden="true"
            >
              <img
                src="/assets/hero-study-desk.jpg"
                alt="Miniature 3D student study desk beside a moonlit window and warm brass lamp"
                width={1408}
                height={768}
                fetchPriority="high"
                className="h-full w-full object-cover object-[72%_32%] opacity-85 lg:object-right"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(90deg, #0b0e14 0%, rgba(11,14,20,0.92) 38%, rgba(11,14,20,0.28) 68%, rgba(11,14,20,0.18) 100%)',
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(11,14,20,0.2) 0%, rgba(11,14,20,0.05) 55%, #0b0e14 96%)',
                }}
              />
            </motion.div>
          ) : (
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-[520px]"
              aria-hidden="true"
              style={{
                background:
                  'radial-gradient(75% 60% at 50% 0%, rgba(37,99,235,0.05), transparent 75%)',
              }}
            />
          )}

          <div className="relative z-10 mx-auto max-w-6xl px-5 pb-16 pt-16 md:px-8 md:pt-24 lg:pb-24">
            <div className={!isNight ? 'lg:grid lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-12' : ''}>
              <motion.div
                initial={motionDisabled ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: EASE_OUT }}
                className="max-w-xl"
              >
                <h1 className="font-serif text-[2.5rem] font-normal leading-[1.04] tracking-[-0.025em] text-[#151c28] dark:text-[#eef2f7] sm:text-[3.5rem] lg:text-[4rem]">
                  A quiet room for 2am student nights.
                </h1>
                <p className="mt-5 max-w-[44ch] text-[1rem] leading-[1.65] text-[#4a5568] dark:text-[#b4bfd2]">
                  Talk through exam freeze, comparison, or insomnia without lectures or clinical
                  jargon. Ocita listens at your pace and remembers what helps when you return.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => onEnterChat('')}
                    className="inline-flex h-11 items-center gap-2 rounded-md bg-[#151c28] px-5 text-[0.875rem] font-medium text-white transition-opacity duration-150 hover:opacity-90 dark:bg-[#eef2f7] dark:text-[#0b0e14]"
                  >
                    <span>Start talking</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </motion.button>
                  <a
                    href="#chats"
                    className="inline-flex h-11 items-center rounded-md border border-[hsl(var(--ink))]/[0.14] bg-[#f4f6f9] px-5 text-[0.875rem] font-medium text-[#151c28] transition-colors duration-150 hover:border-[hsl(var(--ink))]/[0.28] hover:bg-[#e9eef5] dark:border-white/[0.14] dark:bg-[#101520]/80 dark:text-[#eef2f7] dark:hover:border-white/30 dark:hover:bg-[#151c2b]"
                  >
                    See real chats
                  </a>
                </div>
              </motion.div>

              {!isNight && (
                <motion.div
                  initial={motionDisabled ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.48, delay: 0.05, ease: EASE_OUT }}
                  className="mt-10 hidden rounded-2xl border border-[hsl(var(--ink))]/[0.09] bg-white p-2 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.14)] lg:mt-0 lg:block"
                >
                  <div className="overflow-hidden rounded-xl bg-[#0f141e]">
                    <img
                      src="/assets/hero-study-desk.jpg"
                      alt="Miniature 3D student study desk beside a window and warm brass lamp"
                      width={1408}
                      height={768}
                      fetchPriority="high"
                      className="aspect-[16/11] w-full scale-[1.18] object-cover object-[86%_48%]"
                    />
                  </div>
                </motion.div>
              )}
            </div>

            {/* Real coded Ocita UI rising over the lower scene */}
            <motion.div
              initial={motionDisabled ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.08, ease: EASE_OUT }}
              className="mt-14 lg:mt-20"
            >
              <HeroAppPreview
                reduceMotion={motionDisabled}
                onOpenChat={(draft) => onEnterChat(draft)}
              />
            </motion.div>
          </div>
        </section>

        {/* Interactive real chat scenarios */}
        <section id="chats" className="border-b border-[hsl(var(--ink))]/[0.08] py-20 dark:border-white/[0.08] lg:py-28">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <motion.div
              initial={motionDisabled ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_REVEAL}
              transition={{ duration: 0.4, ease: EASE_OUT }}
              className="mb-12 max-w-2xl"
            >
              <h2 className="font-serif text-[2rem] font-normal leading-[1.12] tracking-[-0.02em] text-[#151c28] dark:text-[#eef2f7] sm:text-[2.5rem]">
                Built for what students actually type at midnight
              </h2>
              <p className="mt-3 text-[0.9375rem] leading-relaxed text-[#526075] dark:text-[#9aa5b8]">
                Two to five plain sentences by default. Ocita reflects what you said, checks before
                giving advice, and offers one small next step.
              </p>
            </motion.div>

            <motion.div
              initial={motionDisabled ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_REVEAL}
              transition={{ duration: 0.42, delay: 0.06, ease: EASE_OUT }}
            >
              <InteractiveChatShowcase onOpenChat={(draft) => onEnterChat(draft)} />
            </motion.div>
          </div>
        </section>

        {/* How Ocita holds space — 3D lantern object + staggered feature rows */}
        <section id="how" className="border-b border-[hsl(var(--ink))]/[0.08] py-20 dark:border-white/[0.08] lg:py-28">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 md:px-8 lg:grid-cols-[440px_1fr] lg:gap-16">
            <LanternObject disabled={motionDisabled} isNight={isNight} />

            <div>
              <motion.div
                initial={motionDisabled ? false : { opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT_REVEAL}
                transition={{ duration: 0.4, ease: EASE_OUT }}
              >
                <h2 className="font-serif text-[2rem] font-normal leading-[1.12] tracking-[-0.02em] text-[#151c28] dark:text-[#eef2f7] sm:text-[2.5rem]">
                  Quiet controls when your head is loud
                </h2>
                <p className="mt-3 max-w-[46ch] text-[0.9375rem] leading-relaxed text-[#526075] dark:text-[#9aa5b8]">
                  No streaks, no badges, no noisy dashboards. Every tool inside Ocita exists to
                  lower cognitive load during rough nights.
                </p>
              </motion.div>

              <div className="mt-8 divide-y divide-[hsl(var(--ink))]/[0.08] border-t border-[hsl(var(--ink))]/[0.08] dark:divide-white/[0.08] dark:border-white/[0.08]">
                {HOW_PILLARS.map((item, idx) => (
                  <motion.div
                    key={item.title}
                    initial={motionDisabled ? false : { opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={VIEWPORT_REVEAL}
                    transition={{ duration: 0.35, delay: idx * 0.06, ease: EASE_OUT }}
                    className="flex gap-4 py-5"
                  >
                    <item.Icon
                      className="mt-0.5 h-5 w-5 shrink-0 text-[#2563eb] dark:text-[#6ba8ea]"
                      strokeWidth={1.5}
                    />
                    <div>
                      <h3 className="text-[0.9375rem] font-medium text-[#151c28] dark:text-[#eef2f7]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-[0.875rem] leading-relaxed text-[#526075] dark:text-[#9aa5b8]">
                        {item.copy}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Safety & boundaries */}
        <section id="safety" className="py-20 lg:py-28">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 md:px-8 lg:grid-cols-2 lg:gap-14">
            <motion.div
              initial={motionDisabled ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_REVEAL}
              transition={{ duration: 0.4, ease: EASE_OUT }}
            >
              <h2 className="font-serif text-[2rem] font-normal leading-[1.12] tracking-[-0.02em] text-[#151c28] dark:text-[#eef2f7] sm:text-[2.5rem]">
                Clear boundaries when stakes are high
              </h2>
              <p className="mt-3 max-w-[46ch] text-[0.9375rem] leading-relaxed text-[#526075] dark:text-[#9aa5b8]">
                Ocita is an AI companion, never a therapist, doctor, or replacement for real people.
                When a message signals self-harm or crisis, Ocita stops everything else and surfaces
                real 24/7 human helplines immediately.
              </p>

              <ul className="mt-6 space-y-2.5 text-[0.875rem] text-[#3f4a5c] dark:text-[#b4bfd2]">
                <li className="flex items-center gap-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#c97b1c] dark:bg-[#e09f4c]" />
                  <span>No diagnoses, medication advice, or secrecy promises</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#c97b1c] dark:bg-[#e09f4c]" />
                  <span>Direct crisis screen on every turn with global helplines</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#c97b1c] dark:bg-[#e09f4c]" />
                  <span>One-click Markdown export if you want to share notes with a counselor</span>
                </li>
              </ul>
            </motion.div>

            <motion.div
              initial={motionDisabled ? false : { opacity: 0, y: 12, scale: 0.98 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={VIEWPORT_REVEAL}
              transition={{ duration: 0.42, delay: 0.08, ease: EASE_OUT }}
              className="rounded-xl border border-[#c97b1c]/35 bg-white p-5 shadow-[0_20px_50px_-16px_rgba(15,23,42,0.12)] dark:border-[#e09f4c]/35 dark:bg-[#101520] dark:shadow-[0_20px_50px_-16px_rgba(0,0,0,0.65)]"
            >
              <div className="flex gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#c97b1c]/12 text-[#b86d11] dark:bg-[#e09f4c]/15 dark:text-[#e09f4c]">
                  <LifeBuoy className="h-4 w-4" strokeWidth={1.5} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[1rem] font-semibold text-[#151c28] dark:text-[#eef2f7]">
                    What you said matters
                  </p>
                  <p className="mt-1 text-[0.8125rem] leading-relaxed text-[#526075] dark:text-[#9aa5b8]">
                    You do not have to hold this alone. Reach a real person now.
                  </p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <div className="flex items-center gap-2.5 rounded-lg border border-[hsl(var(--ink))]/[0.08] bg-[#f8fafc] px-3 py-2 dark:border-white/[0.08] dark:bg-[#151c2b]">
                      <Phone
                        className="h-4 w-4 shrink-0 text-[#b86d11] dark:text-[#e09f4c]"
                        strokeWidth={1.5}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[0.8125rem] font-medium text-[#151c28] dark:text-[#eef2f7]">
                          Call or text 988
                        </p>
                        <p className="truncate text-[0.75rem] text-[#64748b] dark:text-[#8490a6]">
                          US & Canada · 24/7
                        </p>
                      </div>
                    </div>
                    <a
                      href="https://findahelpline.com"
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2.5 rounded-lg border border-[hsl(var(--ink))]/[0.08] bg-[#f8fafc] px-3 py-2 transition-colors duration-150 hover:border-[#c97b1c]/45 dark:border-white/[0.08] dark:bg-[#151c2b] dark:hover:border-[#e09f4c]/45"
                    >
                      <ArrowUpRight
                        className="h-4 w-4 shrink-0 text-[#b86d11] dark:text-[#e09f4c]"
                        strokeWidth={1.5}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[0.8125rem] font-medium text-[#151c28] dark:text-[#eef2f7]">
                          findahelpline.com
                        </p>
                        <p className="truncate text-[0.75rem] text-[#64748b] dark:text-[#8490a6]">
                          130+ countries
                        </p>
                      </div>
                    </a>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[hsl(var(--ink))]/[0.08] py-10 dark:border-white/[0.08]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 sm:flex-row sm:items-center md:px-8">
          <div className="flex items-center gap-3">
            <PresenceMark size={24} className="text-[#2563eb] dark:text-[#6ba8ea]" />
            <span className="text-[0.875rem] font-medium text-[#151c28] dark:text-[#eef2f7]">Ocita</span>
            <span className="text-[0.75rem] text-[#64748b] dark:text-[#7c879b]">
              AI companion for students · Not therapy
            </span>
          </div>

          <div className="flex items-center gap-5 text-[0.8125rem] text-[#526075] dark:text-[#9aa5b8]">
            <a
              href="https://findahelpline.com"
              target="_blank"
              rel="noreferrer"
              className="transition-colors duration-150 hover:text-[#151c28] dark:hover:text-[#eef2f7]"
            >
              Find a helpline
            </a>
            <button
              type="button"
              onClick={() => onEnterChat('')}
              className="font-medium text-[#151c28] transition-opacity duration-150 hover:opacity-80 dark:text-[#eef2f7]"
            >
              Open room →
            </button>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default LandingPage
