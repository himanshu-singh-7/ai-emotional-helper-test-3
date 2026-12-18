import React from 'react'
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from 'framer-motion'
import {
  ArrowRight,
  ArrowUpRight,
  Brain,
  Clapperboard,
  LifeBuoy,
  Lock,
  Menu,
  Phone,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { Brand, PresenceMark } from '@/components/Brand.jsx'
import { HeroAppPreview, InteractiveChatShowcase } from '@/components/LandingChatPreview.jsx'
import { ThemeToggle } from '@/components/ThemeToggle.jsx'
import { useAppStore } from '@/store/useAppStore.ts'
import { EASE_OUT, POPOVER_MOTION, VIEWPORT_REVEAL } from '@/lib/motion.ts'

const HOW_PILLARS = [
  {
    Icon: Clapperboard,
    title: 'Animated explainer videos with sound',
    copy: 'Ask how a sorting algorithm, proof, or pathway works. Ocita builds a multi-scene video with a timeline, background music, and sound cues you can edit or export.',
  },
  {
    Icon: SlidersHorizontal,
    title: 'Smart slides without template clutter',
    copy: 'Turn messy lecture notes into a clean deck. Each slide picks a layout that fits the content, from side-by-side comparisons to step tracks and speaker notes.',
  },
  {
    Icon: ShieldCheck,
    title: 'Your pace, plus private memory',
    copy: 'Slow replies down when your head is loud, toggle Focus mode to hide older history, and inspect or delete saved course details anytime.',
  },
]

function LanternObject({ disabled, isNight }) {
  return (
    <motion.div
      initial={disabled ? false : { opacity: 0, y: 12, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={VIEWPORT_REVEAL}
      transition={{ duration: 0.42, ease: EASE_OUT }}
      className="mx-auto w-full max-w-[360px] lg:max-w-[400px]"
    >
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-[#fbfbfb] shadow-[0_14px_34px_-18px_rgba(15,23,42,0.1)] dark:border-white/[0.1] dark:bg-[#12141a] dark:shadow-[0_24px_60px_-18px_rgba(0,0,0,0.75)]">
        <img
          src={isNight ? '/assets/calm-lantern.jpg' : '/assets/calm-lantern-morning.jpg'}
          alt="3D frosted glass bedside lantern beside two smooth river stones"
          width={1024}
          height={1024}
          className="aspect-square w-full object-cover"
        />
      </div>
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
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)

  const { scrollYProgress } = useScroll()
  const progressScale = useSpring(scrollYProgress, { stiffness: 160, damping: 28, restDelta: 0.001 })

  return (
    <div className="min-h-screen bg-white text-[#0f172a] transition-colors duration-300 selection:bg-[#2563eb]/20 dark:bg-[#0b0e14] dark:text-[#eef2f7] dark:selection:bg-[#6ba8ea]/25">
      {/* Sticky header + subtle scroll progress */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/92 backdrop-blur-md transition-colors duration-300 dark:border-white/[0.08] dark:bg-[#0b0e14]/90">
        <div className="relative mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-5 md:px-8">
          <a href="#top" className="focus-visible:outline-none">
            <Brand animateMark={!motionDisabled} />
          </a>

          <nav
            className="hidden items-center gap-7 text-[0.8125rem] font-medium text-[#475569] dark:text-[#a6b1c4] md:flex"
            aria-label="Primary"
          >
            <a
              href="#chats"
              className="transition-colors duration-150 hover:text-[#0f172a] dark:hover:text-[#eef2f7]"
            >
              Real chats
            </a>
            <a
              href="#canvas"
              className="transition-colors duration-150 hover:text-[#0f172a] dark:hover:text-[#eef2f7]"
            >
              Canvas & tools
            </a>
            <a
              href="#safety"
              className="transition-colors duration-150 hover:text-[#0f172a] dark:hover:text-[#eef2f7]"
            >
              Safety
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <ThemeToggle />
            {!user && (
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="hidden h-9 rounded-md px-3 text-[0.8125rem] font-medium text-[#475569] transition-colors duration-150 hover:text-[#0f172a] dark:text-[#a6b1c4] dark:hover:text-[#eef2f7] sm:inline-flex sm:items-center"
              >
                Log in
              </button>
            )}
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => onEnterChat('')}
              className="group inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-[#0f172a] px-3.5 text-[0.8125rem] font-medium text-white transition-opacity duration-150 hover:opacity-90 dark:bg-[#eef2f7] dark:text-[#0b0e14]"
            >
              <span>{user ? 'Open Ocita' : 'Start free'}</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                strokeWidth={1.75}
              />
            </motion.button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-200 text-[#334155] transition-colors hover:bg-slate-100 dark:border-white/[0.1] dark:text-[#cbd5e1] dark:hover:bg-white/[0.06] md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>

          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                {...POPOVER_MOTION}
                style={{ transformOrigin: 'top right' }}
                className="absolute left-4 right-4 top-14 z-40 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-white/[0.1] dark:bg-[#121723] md:hidden"
              >
                <div className="flex flex-col gap-1 text-[0.875rem] font-medium">
                  <a
                    href="#chats"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-2 text-[#1e293b] hover:bg-slate-100 dark:text-[#e2e8f0] dark:hover:bg-white/[0.06]"
                  >
                    Real chats
                  </a>
                  <a
                    href="#canvas"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-2 text-[#1e293b] hover:bg-slate-100 dark:text-[#e2e8f0] dark:hover:bg-white/[0.06]"
                  >
                    Canvas & tools
                  </a>
                  <a
                    href="#safety"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-2 text-[#1e293b] hover:bg-slate-100 dark:text-[#e2e8f0] dark:hover:bg-white/[0.06]"
                  >
                    Safety
                  </a>
                  {!user && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false)
                        onOpenAuth('login')
                      }}
                      className="rounded-lg px-3 py-2 text-left text-[#2563eb] hover:bg-slate-100 dark:text-[#6ba8ea] dark:hover:bg-white/[0.06]"
                    >
                      Log in
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <motion.div
          className="h-[1.5px] w-full origin-left bg-[#2563eb]/75 dark:bg-[#6ba8ea]/70"
          style={{ scaleX: motionDisabled ? 0 : progressScale }}
          aria-hidden="true"
        />
      </header>

      <main id="top">
        {/* Symmetrical centered Hero framed cleanly within the 900px initial desktop fold */}
        <section className="relative overflow-hidden border-b border-slate-200/80 dark:border-white/[0.08] md:min-h-[calc(100dvh-3.5rem)] md:flex md:flex-col md:justify-center">
          {/* Warm atmospheric horizon glow (balanced across Dark lamp + Morning daylight) */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[540px]"
            aria-hidden="true"
            style={{
              background: isNight
                ? 'radial-gradient(66% 52% at 50% 0%, rgba(242,178,99,0.11) 0%, rgba(107,168,234,0.1) 42%, rgba(11,14,20,0) 76%)'
                : 'radial-gradient(72% 58% at 50% 0%, rgba(217,119,6,0.095) 0%, rgba(37,99,235,0.045) 48%, rgba(255,255,255,0) 78%)',
            }}
          />

          <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-10 pt-7 sm:px-5 sm:pb-14 sm:pt-11 md:px-8">
            <motion.div
              initial={motionDisabled ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: EASE_OUT }}
              className="mx-auto max-w-2xl text-center"
            >
              <h1 className="font-serif text-[2.35rem] font-normal leading-[1.08] tracking-[-0.025em] text-[#0f172a] dark:text-[#eef2f7] sm:text-[3.2rem] lg:text-[3.55rem]">
                A quiet desk for late nights{' '}
                <br className="hidden sm:inline" />
                and stuck classes.
              </h1>
              <p className="mx-auto mt-3.5 max-w-[54ch] text-[0.9375rem] leading-[1.65] text-[#334155] dark:text-[#cbd5e1]">
                Talk through exam freeze, 2am overthinking, or notes that still do not click. When plain text is not enough, build an animated video with sound, a clean slide deck, or a practice quiz right beside your chat.
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onEnterChat('')}
                  className="group inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-md bg-[#0f172a] px-5 text-[0.875rem] font-medium text-white transition-opacity duration-150 hover:opacity-90 dark:bg-[#eef2f7] dark:text-[#0b0e14]"
                >
                  <span>Open the room</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                    strokeWidth={1.75}
                  />
                </motion.button>
                <a
                  href="#chats"
                  className="inline-flex h-10 shrink-0 items-center whitespace-nowrap rounded-md border border-slate-300 bg-slate-50 px-4 text-[0.875rem] font-medium text-[#0f172a] transition-colors duration-150 hover:border-slate-400 hover:bg-slate-100 dark:border-white/[0.16] dark:bg-[#131926] dark:text-[#eef2f7] dark:hover:border-white/30 dark:hover:bg-[#192233]"
                >
                  See real examples
                </a>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[0.72rem] font-medium text-[#334155] dark:text-[#cbd5e1] sm:gap-x-6 sm:text-[0.75rem]">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <Lock className="h-3.5 w-3.5 text-[#2563eb] dark:text-[#6ba8ea]" strokeWidth={1.7} />
                  <span className="sm:hidden">Private account</span>
                  <span className="hidden sm:inline">Private student account</span>
                </span>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <Brain className="h-3.5 w-3.5 text-[#2563eb] dark:text-[#6ba8ea]" strokeWidth={1.7} />
                  <span className="sm:hidden">Thinking trace</span>
                  <span className="hidden sm:inline">Visible Thinking trace</span>
                </span>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <LifeBuoy className="h-3.5 w-3.5 text-[#b86d11] dark:text-[#f0a84b]" strokeWidth={1.7} />
                  <span className="sm:hidden">24/7 helplines</span>
                  <span className="hidden sm:inline">24/7 helplines built in</span>
                </span>
              </div>
            </motion.div>

            {/* Interactive Live Product Preview centered inside the first viewport */}
            <motion.div
              initial={motionDisabled ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08, ease: EASE_OUT }}
              className="mt-6 sm:mt-7"
            >
              <HeroAppPreview
                reduceMotion={motionDisabled}
                onOpenChat={(draft) => onEnterChat(draft)}
              />
            </motion.div>
          </div>
        </section>

        {/* Interactive real chat scenarios */}
        <section
          id="chats"
          className="border-b border-slate-200/80 py-14 dark:border-white/[0.08] lg:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-5 md:px-8">
            <motion.div
              initial={motionDisabled ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_REVEAL}
              transition={{ duration: 0.4, ease: EASE_OUT }}
              className="mb-8 max-w-2xl"
            >
              <h2 className="font-serif text-[2rem] font-normal leading-[1.12] tracking-[-0.02em] text-[#0f172a] dark:text-[#eef2f7] sm:text-[2.5rem]">
                What students actually type at 1am
              </h2>
              <p className="mt-2.5 text-[0.9375rem] leading-relaxed text-[#475569] dark:text-[#a6b1c4]">
                Direct, human replies without therapy cliches. Ocita reads your pace, asks before handing out advice, and opens a side studio when a concept is easier to watch or step through.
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

        {/* Canvas & calm tools */}
        <section
          id="canvas"
          className="border-b border-slate-200/80 py-14 dark:border-white/[0.08] lg:py-20"
        >
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-5 md:px-8 lg:grid-cols-[400px_1fr] lg:gap-14">
            <LanternObject disabled={motionDisabled} isNight={isNight} />

            <div>
              <motion.div
                initial={motionDisabled ? false : { opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT_REVEAL}
                transition={{ duration: 0.4, ease: EASE_OUT }}
              >
                <h2 className="font-serif text-[2rem] font-normal leading-[1.12] tracking-[-0.02em] text-[#0f172a] dark:text-[#eef2f7] sm:text-[2.5rem]">
                  Tools that stay out of your way
                </h2>
                <p className="mt-2.5 max-w-[48ch] text-[0.9375rem] leading-relaxed text-[#475569] dark:text-[#a6b1c4]">
                  Keep the screen calm when you just need to think, or open the side studio to turn rough notes into videos, slides, and recall checks.
                </p>
              </motion.div>

              <div className="mt-6 divide-y divide-slate-200/90 border-t border-slate-200/90 dark:divide-white/[0.08] dark:border-white/[0.08]">
                {HOW_PILLARS.map((item, idx) => (
                  <motion.div
                    key={item.title}
                    initial={motionDisabled ? false : { opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={VIEWPORT_REVEAL}
                    transition={{ duration: 0.35, delay: idx * 0.06, ease: EASE_OUT }}
                    className="flex gap-4 py-4"
                  >
                    <item.Icon
                      className="mt-0.5 h-5 w-5 shrink-0 text-[#2563eb] dark:text-[#6ba8ea]"
                      strokeWidth={1.6}
                    />
                    <div>
                      <h3 className="text-[0.9375rem] font-medium text-[#0f172a] dark:text-[#eef2f7]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-[0.875rem] leading-relaxed text-[#475569] dark:text-[#a6b1c4]">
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
        <section id="safety" className="py-14 lg:py-20">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-5 md:px-8 lg:grid-cols-2 lg:gap-14">
            <motion.div
              initial={motionDisabled ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_REVEAL}
              transition={{ duration: 0.4, ease: EASE_OUT }}
            >
              <h2 className="font-serif text-[2rem] font-normal leading-[1.12] tracking-[-0.02em] text-[#0f172a] dark:text-[#eef2f7] sm:text-[2.5rem]">
                Clear lines when things get heavy
              </h2>
              <p className="mt-2.5 max-w-[46ch] text-[0.9375rem] leading-relaxed text-[#475569] dark:text-[#a6b1c4]">
                Ocita is software, never a therapist, doctor, or substitute for people in your life. When a message points to self-harm or crisis, it stops normal chat and puts real 24/7 human helplines on screen right away.
              </p>

              <ul className="mt-5 space-y-2.5 text-[0.875rem] text-[#334155] dark:text-[#cbd5e1]">
                <li className="flex items-center gap-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#b86d11] dark:bg-[#f0a84b]" />
                  <span>No diagnoses, medication advice, or secrecy promises</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#b86d11] dark:bg-[#f0a84b]" />
                  <span>Direct crisis screen on every turn with global helplines</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#b86d11] dark:bg-[#f0a84b]" />
                  <span>One-click Markdown export if you want to share notes with a counselor</span>
                </li>
              </ul>
            </motion.div>

            <motion.div
              initial={motionDisabled ? false : { opacity: 0, y: 12, scale: 0.98 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={VIEWPORT_REVEAL}
              transition={{ duration: 0.42, delay: 0.08, ease: EASE_OUT }}
              className="rounded-xl border border-amber-600/35 bg-[#fffdf9] p-5 shadow-[0_14px_34px_-16px_rgba(15,23,42,0.1)] dark:border-amber-400/40 dark:bg-[#131926] dark:shadow-[0_20px_50px_-16px_rgba(0,0,0,0.65)]"
            >
              <div className="flex gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-600/12 text-[#b86d11] dark:bg-amber-400/15 dark:text-[#f0a84b]">
                  <LifeBuoy className="h-4 w-4" strokeWidth={1.65} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[1rem] font-semibold text-[#0f172a] dark:text-[#eef2f7]">
                    What you said matters
                  </p>
                  <p className="mt-1 text-[0.8125rem] leading-relaxed text-[#475569] dark:text-[#cbd5e1]">
                    You do not have to hold this alone. Reach a real person now.
                  </p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-white/[0.12] dark:bg-[#1a2233]">
                      <Phone
                        className="h-4 w-4 shrink-0 text-[#b86d11] dark:text-[#f0a84b]"
                        strokeWidth={1.6}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[0.8125rem] font-medium text-[#0f172a] dark:text-[#eef2f7]">
                          Call or text 988
                        </p>
                        <p className="truncate text-[0.75rem] text-[#475569] dark:text-[#94a3b8]">
                          US &amp; Canada • 24/7
                        </p>
                      </div>
                    </div>
                    <a
                      href="https://findahelpline.com"
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 transition-colors duration-150 hover:border-amber-600/45 dark:border-white/[0.12] dark:bg-[#1a2233] dark:hover:border-amber-400/50"
                    >
                      <ArrowUpRight
                        className="h-4 w-4 shrink-0 text-[#b86d11] dark:text-[#f0a84b]"
                        strokeWidth={1.6}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[0.8125rem] font-medium text-[#0f172a] dark:text-[#eef2f7]">
                          findahelpline.com
                        </p>
                        <p className="truncate text-[0.75rem] text-[#475569] dark:text-[#94a3b8]">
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

      <footer className="border-t border-slate-200/80 py-9 dark:border-white/[0.08]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-5 md:px-8">
          <div className="flex items-center gap-3">
            <PresenceMark size={24} className="text-[#2563eb] dark:text-[#6ba8ea]" />
            <span className="text-[0.875rem] font-medium text-[#0f172a] dark:text-[#eef2f7]">Ocita</span>
            <span className="text-[0.75rem] text-[#334155] dark:text-[#cbd5e1]">
              AI companion for students • Not therapy
            </span>
          </div>

          <div className="flex items-center gap-5 text-[0.8125rem] text-[#475569] dark:text-[#a6b1c4]">
            <a
              href="https://findahelpline.com"
              target="_blank"
              rel="noreferrer"
              className="transition-colors duration-150 hover:text-[#0f172a] dark:hover:text-[#eef2f7]"
            >
              Find a helpline
            </a>
            <button
              type="button"
              onClick={() => onEnterChat('')}
              className="font-medium text-[#0f172a] transition-opacity duration-150 hover:opacity-80 dark:text-[#eef2f7]"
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
