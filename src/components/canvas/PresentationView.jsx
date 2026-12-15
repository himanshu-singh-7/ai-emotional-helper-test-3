import React from 'react'
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Maximize2,
  MessageSquarePlus,
  StickyNote,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const SLIDE_THEMES = {
  midnight: {
    label: 'Midnight',
    dot: '#60a5fa',
    bg: 'bg-[#0e1422] text-[#edf2fb]',
    border: 'border-[#24314a]',
    accent: 'text-[#7ab8ff]',
    accentBg: 'bg-[#7ab8ff]/15 text-[#9bc9ff] border-[#7ab8ff]/25',
    muted: 'text-[#9aa7bf]',
    bullet: 'bg-[#7ab8ff]',
  },
  porcelain: {
    label: 'Porcelain',
    dot: '#2563eb',
    bg: 'bg-[#faf9f5] text-[#172030]',
    border: 'border-[#e3dfd4]',
    accent: 'text-[#1d5fd6]',
    accentBg: 'bg-[#1d5fd6]/10 text-[#1d5fd6] border-[#1d5fd6]/20',
    muted: 'text-[#5b6577]',
    bullet: 'bg-[#1d5fd6]',
  },
  lamp: {
    label: 'Warm Lamp',
    dot: '#d97706',
    bg: 'bg-[#1a1612] text-[#f7efe6]',
    border: 'border-[#342a21]',
    accent: 'text-[#f2b263]',
    accentBg: 'bg-[#f2b263]/15 text-[#f7c88a] border-[#f2b263]/25',
    muted: 'text-[#b9aa99]',
    bullet: 'bg-[#f2b263]',
  },
  sage: {
    label: 'Calm Sage',
    dot: '#34d399',
    bg: 'bg-[#101c19] text-[#ebf5f1]',
    border: 'border-[#213831]',
    accent: 'text-[#6ee7b7]',
    accentBg: 'bg-[#6ee7b7]/15 text-[#8ff0cb] border-[#6ee7b7]/25',
    muted: 'text-[#96b2a8]',
    bullet: 'bg-[#6ee7b7]',
  },
}

export function presentationToMarkdown(artifact) {
  const lines = [`# ${artifact.title}`, '']
  if (artifact.subtitle) lines.push(artifact.subtitle, '')
  artifact.slides.forEach((slide, idx) => {
    lines.push(`## ${idx + 1}. ${slide.title}`)
    if (slide.subtitle) lines.push(`*${slide.subtitle}*`)
    if (slide.highlight) lines.push(`> ${slide.highlight}`)
    slide.bullets.forEach((b) => lines.push(`- ${b}`))
    if (slide.speakerNotes) lines.push('', `Speaker notes: ${slide.speakerNotes}`)
    lines.push('')
  })
  return lines.join('\n')
}

export function presentationToHtml(artifact) {
  const escape = (s = '') =>
    String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')

  const slidesHtml = artifact.slides
    .map(
      (s, i) => `<section class="slide">
  <div class="meta">Slide ${i + 1} / ${artifact.slides.length}</div>
  <h2>${escape(s.title)}</h2>
  ${s.subtitle ? `<p class="sub">${escape(s.subtitle)}</p>` : ''}
  ${s.highlight ? `<div class="highlight">${escape(s.highlight)}</div>` : ''}
  ${s.bullets?.length ? `<ul>${s.bullets.map((b) => `<li>${escape(b)}</li>`).join('')}</ul>` : ''}
  ${s.speakerNotes ? `<p class="notes">Notes: ${escape(s.speakerNotes)}</p>` : ''}
</section>`
    )
    .join('\n')

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escape(artifact.title)}</title>
<style>
  body { margin:0; font-family: system-ui, -apple-system, sans-serif; background:#0b0e14; color:#edf2fb; padding:32px; }
  h1 { max-width:920px; margin:0 auto 24px; font-size:24px; }
  .slide { max-width:920px; margin:0 auto 28px; padding:40px; border-radius:16px; background:#121826; border:1px solid #24314a; page-break-after:always; }
  .meta { font-size:12px; color:#8b99b5; text-transform:uppercase; letter-spacing:.08em; margin-bottom:14px; }
  h2 { margin:0 0 12px; font-size:30px; line-height:1.2; }
  .sub { color:#b2bfd6; font-size:17px; margin:0 0 16px; }
  .highlight { margin:16px 0; padding:14px 18px; border-left:3px solid #7ab8ff; background:rgba(122,184,255,.1); border-radius:8px; font-weight:500; }
  ul { margin:18px 0 0; padding-left:22px; line-height:1.7; font-size:17px; }
  li + li { margin-top:8px; }
  .notes { margin-top:22px; padding-top:14px; border-top:1px solid #24314a; font-size:13px; color:#9aa7bf; }
  @media print { body { background:#fff; color:#111; padding:0; } .slide { background:#fff; color:#111; border-color:#ddd; } }
</style>
</head>
<body>
<h1>${escape(artifact.title)}</h1>
${slidesHtml}
</body>
</html>`
}

export function PresentationView({ artifact, onAskOcita }) {
  const slides = artifact?.slides ?? []
  const [index, setIndex] = React.useState(0)
  const [themeKey, setThemeKey] = React.useState(artifact?.theme || 'midnight')
  const [gridOpen, setGridOpen] = React.useState(false)
  const [notesOpen, setNotesOpen] = React.useState(true)
  const stageRef = React.useRef(null)

  React.useEffect(() => {
    setIndex(0)
    setGridOpen(false)
    setThemeKey(artifact?.theme || 'midnight')
  }, [artifact?.id, artifact?.theme])

  const safeIndex = Math.min(index, Math.max(0, slides.length - 1))
  const slide = slides[safeIndex]
  const theme = SLIDE_THEMES[themeKey] || SLIDE_THEMES.midnight

  const prev = React.useCallback(() => setIndex((i) => Math.max(0, i - 1)), [])
  const next = React.useCallback(
    () => setIndex((i) => Math.min(slides.length - 1, i + 1)),
    [slides.length]
  )

  const toggleFullscreen = async () => {
    const el = stageRef.current
    if (!el) return
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else if (el.requestFullscreen) {
        await el.requestFullscreen()
      }
    } catch {
      /* ignore fullscreen restrictions */
    }
  }

  if (!slide) return null

  return (
    <div
      className="flex h-full flex-col outline-none"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') prev()
        if (e.key === 'ArrowRight') next()
      }}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[hsl(var(--ink))]/[0.08] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[0.75rem] tabular-nums text-soft">
            Slide {safeIndex + 1} / {slides.length}
          </span>
          <div className="ml-2 flex items-center gap-1.5" aria-label="Slide theme">
            {Object.entries(SLIDE_THEMES).map(([key, t]) => (
              <button
                key={key}
                type="button"
                onClick={() => setThemeKey(key)}
                title={t.label}
                aria-label={`${t.label} slide theme`}
                className={cn(
                  'h-4 w-4 rounded-full border transition-transform',
                  themeKey === key
                    ? 'scale-110 border-[hsl(var(--ink))] ring-2 ring-[hsl(var(--accent))]/40'
                    : 'border-transparent opacity-75 hover:opacity-100'
                )}
                style={{ backgroundColor: t.dot }}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setGridOpen((v) => !v)}
            data-active={gridOpen}
            className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[0.75rem] text-soft transition-colors hover:bg-[hsl(var(--ink))]/[0.06] hover:text-ink data-[active=true]:bg-[hsl(var(--ink))]/[0.08] data-[active=true]:text-ink"
          >
            <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Overview</span>
          </button>
          <button
            type="button"
            onClick={() => setNotesOpen((v) => !v)}
            data-active={notesOpen}
            className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[0.75rem] text-soft transition-colors hover:bg-[hsl(var(--ink))]/[0.06] hover:text-ink data-[active=true]:bg-[hsl(var(--ink))]/[0.08] data-[active=true]:text-ink"
          >
            <StickyNote className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Notes</span>
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            title="Present fullscreen"
            aria-label="Present fullscreen"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-soft transition-colors hover:bg-[hsl(var(--ink))]/[0.06] hover:text-ink"
          >
            <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>
        </div>
      </div>

      {/* Stage or Overview Grid */}
      <div className="overlay-scroll flex-1 overflow-y-auto p-4 md:p-5">
        {gridOpen ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {slides.map((s, i) => (
              <button
                key={s.id || i}
                type="button"
                onClick={() => {
                  setIndex(i)
                  setGridOpen(false)
                }}
                className={cn(
                  'rounded-xl border p-4 text-left transition-all',
                  theme.bg,
                  i === safeIndex
                    ? 'border-[hsl(var(--accent))] ring-2 ring-[hsl(var(--accent))]/30'
                    : cn(theme.border, 'opacity-85 hover:opacity-100')
                )}
              >
                <p className={cn('font-mono text-[0.6875rem] uppercase tracking-wider', theme.accent)}>
                  {i + 1} · {s.layout}
                </p>
                <p className="mt-1.5 line-clamp-2 text-[0.9375rem] font-semibold leading-snug">
                  {s.title}
                </p>
                {s.bullets?.[0] && (
                  <p className={cn('mt-2 line-clamp-2 text-[0.75rem]', theme.muted)}>
                    • {s.bullets[0]}
                  </p>
                )}
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            <div
              ref={stageRef}
              className={cn(
                'relative flex min-h-[300px] flex-col justify-between rounded-xl border p-6 shadow-lift md:aspect-[16/10] md:p-8',
                theme.bg,
                theme.border
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={cn('font-mono text-[0.6875rem] uppercase tracking-widest', theme.accent)}>
                  {artifact.title}
                </span>
                <span className={cn('font-mono text-[0.75rem] tabular-nums', theme.muted)}>
                  {safeIndex + 1} / {slides.length}
                </span>
              </div>

              <div
                className={cn(
                  'my-auto py-4',
                  slide.layout === 'title' && 'text-center',
                  slide.layout === 'quote' && 'mx-auto max-w-xl text-center'
                )}
              >
                <h3
                  className={cn(
                    'font-semibold tracking-tight',
                    slide.layout === 'title'
                      ? 'text-[1.625rem] leading-[1.15] md:text-[2rem]'
                      : 'text-[1.25rem] leading-[1.2] md:text-[1.5rem]'
                  )}
                >
                  {slide.title}
                </h3>

                {slide.subtitle && (
                  <p className={cn('mt-2 text-[0.9375rem] leading-relaxed', theme.muted)}>
                    {slide.subtitle}
                  </p>
                )}

                {slide.highlight && (
                  <div
                    className={cn(
                      'mt-4 rounded-lg border px-4 py-2.5 text-[0.875rem] font-medium',
                      theme.accentBg,
                      slide.layout === 'title' && 'mx-auto inline-block'
                    )}
                  >
                    {slide.highlight}
                  </div>
                )}

                {Array.isArray(slide.bullets) && slide.bullets.length > 0 && (
                  <ul
                    className={cn(
                      'mt-4 space-y-2.5 text-[0.9375rem] leading-relaxed',
                      slide.layout === 'split' && 'grid gap-3 space-y-0 sm:grid-cols-2'
                    )}
                  >
                    {slide.bullets.map((b, bi) => (
                      <li
                        key={bi}
                        className={cn(
                          'flex items-start gap-2.5',
                          slide.layout === 'split' && 'rounded-lg border border-white/10 bg-white/[0.03] p-3'
                        )}
                      >
                        <span
                          className={cn('mt-2 h-1.5 w-1.5 shrink-0 rounded-full', theme.bullet)}
                          aria-hidden="true"
                        />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex items-center gap-1.5 pt-2">
                {slides.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Go to slide ${i + 1}`}
                    className={cn(
                      'h-1.5 flex-1 rounded-full transition-opacity',
                      i === safeIndex ? 'opacity-100' : 'opacity-25 hover:opacity-50',
                      theme.bullet
                    )}
                  />
                ))}
              </div>
            </div>

            {notesOpen && slide.speakerNotes && (
              <div className="rounded-xl border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))] p-3.5">
                <p className="font-mono text-[0.6875rem] uppercase tracking-wider text-muted-ink">
                  Speaker Notes
                </p>
                <p className="mt-1 text-[0.875rem] leading-relaxed text-soft">
                  {slide.speakerNotes}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <div className="flex items-center justify-between gap-2 border-t border-[hsl(var(--ink))]/[0.08] px-4 py-2.5">
        <button
          type="button"
          onClick={() =>
            onAskOcita?.(
              `On slide ${safeIndex + 1} ("${slide.title}") of "${artifact.title}", can you `
            )
          }
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] px-2.5 text-[0.75rem] font-medium text-soft transition-colors hover:text-ink"
        >
          <MessageSquarePlus className="h-3.5 w-3.5" strokeWidth={1.6} />
          <span>Tweak slide</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={prev}
            disabled={safeIndex === 0}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] px-2.5 text-[0.8125rem] font-medium text-ink transition-colors hover:bg-[hsl(var(--surface-2))] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.6} />
            <span>Prev</span>
          </button>
          <button
            type="button"
            onClick={next}
            disabled={safeIndex === slides.length - 1}
            className="inline-flex h-8 items-center gap-1 rounded-md bg-[hsl(var(--accent))] px-3 text-[0.8125rem] font-medium text-[hsl(var(--accent-foreground))] transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>
      </div>
    </div>
  )
}

export default PresentationView
