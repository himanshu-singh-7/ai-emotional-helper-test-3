import React from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Columns2,
  GitCommitHorizontal,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Maximize2,
  MessageSquarePlus,
  Quote,
  SlidersHorizontal,
  Sparkles,
  StickyNote,
  TrendingUp,
} from 'lucide-react'
import { useAppStore } from '@/store/useAppStore.ts'
import { cn } from '@/lib/utils'

const SLIDE_THEMES = {
  midnight: {
    label: 'Midnight',
    dot: '#60a5fa',
    bg: 'bg-[#0c111d] text-[#eef2f8]',
    card: 'bg-[#121a2b] border-[#22304b]',
    cardMuted: 'bg-[#0f1624] border-[#1c273e]',
    border: 'border-[#22304b]',
    rule: 'border-white/[0.1]',
    accent: 'text-[#7ab8ff]',
    accentLine: 'bg-[#7ab8ff]',
    accentBg: 'bg-[#7ab8ff]/10 text-[#b8d8ff] border-[#7ab8ff]/25',
    muted: 'text-[#9aa7bf]',
    hexBg: '#0c111d',
    hexCard: '#121a2b',
    hexText: '#eef2f8',
    hexMuted: '#9aa7bf',
    hexAccent: '#7ab8ff',
    hexBorder: 'rgba(148,163,184,0.2)',
  },
  porcelain: {
    label: 'Porcelain',
    dot: '#2563eb',
    bg: 'bg-[#fbfaf6] text-[#141c2b]',
    card: 'bg-white border-[#e5e0d4]',
    cardMuted: 'bg-[#f4f1e8] border-[#e5e0d4]',
    border: 'border-[#e5e0d4]',
    rule: 'border-[#141c2b]/[0.1]',
    accent: 'text-[#1d5fd6]',
    accentLine: 'bg-[#1d5fd6]',
    accentBg: 'bg-[#1d5fd6]/[0.07] text-[#1d5fd6] border-[#1d5fd6]/20',
    muted: 'text-[#5a6476]',
    hexBg: '#fbfaf6',
    hexCard: '#ffffff',
    hexText: '#141c2b',
    hexMuted: '#5a6476',
    hexAccent: '#1d5fd6',
    hexBorder: 'rgba(20,28,43,0.12)',
  },
  lamp: {
    label: 'Warm Lamp',
    dot: '#d97706',
    bg: 'bg-[#16120e] text-[#f6eee4]',
    card: 'bg-[#211b14] border-[#382d22]',
    cardMuted: 'bg-[#1c1610] border-[#30271d]',
    border: 'border-[#382d22]',
    rule: 'border-[#f6eee4]/[0.1]',
    accent: 'text-[#f2b263]',
    accentLine: 'bg-[#f2b263]',
    accentBg: 'bg-[#f2b263]/12 text-[#fbd6a4] border-[#f2b263]/25',
    muted: 'text-[#b9aa99]',
    hexBg: '#16120e',
    hexCard: '#211b14',
    hexText: '#f6eee4',
    hexMuted: '#b9aa99',
    hexAccent: '#f2b263',
    hexBorder: 'rgba(246,238,228,0.14)',
  },
  sage: {
    label: 'Calm Sage',
    dot: '#34d399',
    bg: 'bg-[#0e1815] text-[#eaf4f0]',
    card: 'bg-[#14231e] border-[#223931]',
    cardMuted: 'bg-[#111d19] border-[#1d312a]',
    border: 'border-[#223931]',
    rule: 'border-[#eaf4f0]/[0.1]',
    accent: 'text-[#6ee7b7]',
    accentLine: 'bg-[#6ee7b7]',
    accentBg: 'bg-[#6ee7b7]/12 text-[#a7f3d0] border-[#6ee7b7]/25',
    muted: 'text-[#96b2a8]',
    hexBg: '#0e1815',
    hexCard: '#14231e',
    hexText: '#eaf4f0',
    hexMuted: '#96b2a8',
    hexAccent: '#6ee7b7',
    hexBorder: 'rgba(234,244,240,0.14)',
  },
}

const LAYOUT_OPTIONS = [
  { id: 'title', label: 'Cover', icon: Sparkles },
  { id: 'split', label: 'Split', icon: Columns2 },
  { id: 'editorial', label: 'Editorial', icon: List },
  { id: 'metrics', label: 'Metrics', icon: TrendingUp },
  { id: 'compare', label: 'Compare', icon: SlidersHorizontal },
  { id: 'timeline', label: 'Steps', icon: GitCommitHorizontal },
  { id: 'gallery', label: 'Gallery', icon: ImageIcon },
  { id: 'quote', label: 'Thesis', icon: Quote },
]

function normalizeLayout(layout, index) {
  if (layout === 'bullets') return 'editorial'
  if (
    ['title', 'split', 'editorial', 'metrics', 'compare', 'timeline', 'gallery', 'quote', 'summary'].includes(
      layout
    )
  ) {
    return layout
  }
  return index === 0 ? 'title' : 'split'
}

function resolveSlideImageSrc(url, fallbackUrl) {
  const s = String(url || '').trim()
  if (!s) return ''
  if (s.startsWith('data:') || s.startsWith('blob:') || s.startsWith('/api/media')) return s
  if (!/^https?:\/\//i.test(s)) return s
  const fb = fallbackUrl && /^https?:\/\//i.test(fallbackUrl) ? `&fallback=${encodeURIComponent(fallbackUrl)}` : ''
  return `/api/media?url=${encodeURIComponent(s)}${fb}`
}

function SmartSlideImage({
  url,
  fallbackUrl = '',
  alt = '',
  caption = '',
  kind = 'photo',
  theme,
  className = '',
}) {
  const [stage, setStage] = React.useState('proxy') // 'proxy' | 'direct' | 'fallback' | 'hidden'
  React.useEffect(() => {
    setStage('proxy')
  }, [url, fallbackUrl])

  if (!url || stage === 'hidden') return null
  const src =
    stage === 'proxy'
      ? resolveSlideImageSrc(url, fallbackUrl)
      : stage === 'direct'
        ? url
        : fallbackUrl

  if (!src) return null

  const isLogo = kind === 'logo'
  const isPortrait = kind === 'portrait'

  return (
    <figure className={cn('overflow-hidden rounded-xl border', theme.card, className)}>
      <div
        className={cn(
          'flex items-center justify-center overflow-hidden',
          isLogo
            ? 'h-24 bg-white/95 p-3'
            : isPortrait
              ? 'aspect-[4/3] max-h-52 w-full bg-black/20'
              : 'aspect-[16/10] max-h-52 w-full bg-black/20'
        )}
      >
        <img
          src={src}
          alt={alt || caption || 'Slide visual'}
          loading="lazy"
          onError={() => {
            if (stage === 'proxy' && url !== src) setStage('direct')
            else if (stage !== 'fallback' && fallbackUrl) setStage('fallback')
            else setStage('hidden')
          }}
          className={cn(
            isLogo
              ? 'max-h-full max-w-full object-contain'
              : isPortrait
                ? 'h-full w-full object-cover object-top'
                : 'h-full w-full object-cover'
          )}
        />
      </div>
      {caption && (
        <figcaption className={cn('border-t px-3 py-1.5 text-[0.72rem] leading-snug', theme.border, theme.muted)}>
          {caption}
        </figcaption>
      )}
    </figure>
  )
}

function adaptSlideMetrics(slide) {
  if (Array.isArray(slide.metrics) && slide.metrics.length > 0) return slide.metrics.slice(0, 4)
  const fromBullets = (slide.bullets || []).slice(0, 3).map((b, i) => {
    const match = b.match(/([~≈$]?\d[\d,.]*(?:%|x|ms|s|min|hr|k|M)?|\bO\([^)]+\))/i)
    if (match) {
      const value = match[1]
      const rest = b.replace(match[1], '').replace(/^[\s:–-]+|[\s:–-]+$/g, '').trim()
      return { value, label: rest || b, note: '' }
    }
    const colon = b.indexOf(':')
    if (colon > 0 && colon < 22) {
      return { value: b.slice(0, colon).trim(), label: b.slice(colon + 1).trim(), note: '' }
    }
    return { value: `0${i + 1}`, label: b, note: '' }
  })
  if (fromBullets.length === 0 && slide.highlight) {
    return [{ value: slide.highlight, label: slide.subtitle || slide.title, note: '' }]
  }
  return fromBullets
}

function adaptSlideCompare(slide) {
  if (slide.compare?.left && slide.compare?.right) return slide.compare
  const bullets = slide.bullets || []
  const mid = Math.ceil(bullets.length / 2)
  return {
    left: {
      heading: slide.subtitle ? 'Primary focus' : 'Core principle',
      points: bullets.slice(0, mid),
    },
    right: {
      heading: 'In practice',
      points: bullets.slice(mid).length > 0 ? bullets.slice(mid) : slide.highlight ? [slide.highlight] : [],
    },
  }
}

function adaptSlideSteps(slide) {
  if (Array.isArray(slide.steps) && slide.steps.length > 0) return slide.steps.slice(0, 5)
  return (slide.bullets || []).slice(0, 5).map((b) => {
    const colon = b.indexOf(':')
    if (colon > 0 && colon < 28) {
      return { label: b.slice(0, colon).trim(), detail: b.slice(colon + 1).trim() }
    }
    return { label: b, detail: '' }
  })
}

export function presentationToMarkdown(artifact) {
  const lines = [`# ${artifact.title}`, '']
  if (artifact.subtitle) lines.push(artifact.subtitle, '')
  artifact.slides.forEach((slide, idx) => {
    lines.push(`## ${idx + 1}. ${slide.title}`)
    if (slide.subtitle) lines.push(`*${slide.subtitle}*`)
    if (slide.highlight) lines.push(`> ${slide.highlight}`)
    if (slide.imageUrl) lines.push(`![${slide.imageAlt || slide.title}](${slide.imageUrl})`)
    ;(slide.gallery || []).forEach((g) => {
      if (g?.url) lines.push(`![${g.alt || g.caption || slide.title}](${g.url})`)
    })
    ;(slide.bullets || []).forEach((b) => lines.push(`- ${b}`))
    ;(slide.metrics || []).forEach((m) => lines.push(`- **${m.value}**: ${m.label}`))
    ;(slide.steps || []).forEach((s, si) => lines.push(`${si + 1}. **${s.label}**${s.detail ? `: ${s.detail}` : ''}`))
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

  const t = SLIDE_THEMES[artifact?.theme] || SLIDE_THEMES.midnight

  const renderSlideBody = (s, idx) => {
    const layout = normalizeLayout(s.layout, idx)
    if (layout === 'metrics') {
      const items = adaptSlideMetrics(s)
      return `<div class="metrics">${items
        .map(
          (m) =>
            `<div class="m-card"><div class="m-val">${escape(m.value)}</div><div class="m-lbl">${escape(m.label)}</div></div>`
        )
        .join('')}</div>`
    }
    if (layout === 'compare') {
      const cmp = adaptSlideCompare(s)
      return `<div class="cols">
        <div class="col-card"><h4>${escape(cmp.left.heading)}</h4><ul>${cmp.left.points.map((p) => `<li>${escape(p)}</li>`).join('')}</ul></div>
        <div class="col-card"><h4>${escape(cmp.right.heading)}</h4><ul>${cmp.right.points.map((p) => `<li>${escape(p)}</li>`).join('')}</ul></div>
      </div>`
    }
    if (layout === 'timeline') {
      const steps = adaptSlideSteps(s)
      return `<div class="steps">${steps
        .map(
          (st, si) =>
            `<div class="step"><span class="step-num">${si + 1}</span><div><strong>${escape(st.label)}</strong>${st.detail ? `<p>${escape(st.detail)}</p>` : ''}</div></div>`
        )
        .join('')}</div>`
    }
    if (layout === 'gallery' && Array.isArray(s.gallery) && s.gallery.length > 0) {
      return `<div class="gallery">${s.gallery
        .slice(0, 4)
        .map(
          (g) =>
            `<figure class="g-item"><img src="${escape(g.url)}" alt="${escape(g.alt || g.caption || s.title)}" />${g.caption ? `<figcaption>${escape(g.caption)}</figcaption>` : ''}</figure>`
        )
        .join('')}</div>${s.bullets?.length ? `<ul class="ruled">${s.bullets.map((b) => `<li>${escape(b)}</li>`).join('')}</ul>` : ''}`
    }
    const imgHtml = s.imageUrl
      ? `<figure class="slide-img ${s.imageKind === 'logo' ? 'is-logo' : ''}"><img src="${escape(s.imageUrl)}" alt="${escape(s.imageAlt || s.title)}" />${s.imageCaption ? `<figcaption>${escape(s.imageCaption)}</figcaption>` : ''}</figure>`
      : ''
    return `${imgHtml}${s.highlight ? `<div class="highlight">${escape(s.highlight)}</div>` : ''}
      ${s.bullets?.length ? `<ul class="ruled">${s.bullets.map((b) => `<li>${escape(b)}</li>`).join('')}</ul>` : ''}`
  }

  const slidesHtml = (artifact.slides || [])
    .map((s, i) => {
      const layout = normalizeLayout(s.layout, i)
      return `<section class="slide layout-${layout}" data-index="${i}">
  <div class="meta"><span>${escape(s.kicker || artifact.title)}</span><span>${i + 1} / ${artifact.slides.length}</span></div>
  <div class="body">
    <h2>${escape(s.title)}</h2>
    ${s.subtitle ? `<p class="sub">${escape(s.subtitle)}</p>` : ''}
    ${renderSlideBody(s, i)}
  </div>
  ${s.speakerNotes ? `<p class="notes">Notes: ${escape(s.speakerNotes)}</p>` : ''}
</section>`
    })
    .join('\n')

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escape(artifact.title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Newsreader:opsz,wght@6..72,400;6..72,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
<style>
  * { box-sizing:border-box; }
  body { margin:0; font-family:"Plus Jakarta Sans",system-ui,sans-serif; background:${t.hexBg}; color:${t.hexText}; padding:28px; }
  .deck { max-width:960px; margin:0 auto; }
  .slide { display:flex; flex-direction:column; justify-content:space-between; min-height:520px; margin:0 auto 28px; padding:40px 44px; border-radius:16px; background:${t.hexCard}; border:1px solid ${t.hexBorder}; page-break-after:always; }
  .meta { display:flex; justify-content:space-between; font-family:"JetBrains Mono",monospace; font-size:12px; color:${t.hexMuted}; }
  .body { my:auto; padding:24px 0; }
  h2 { margin:0 0 12px; font-family:"Newsreader",Georgia,serif; font-size:36px; font-weight:500; line-height:1.15; letter-spacing:-0.015em; }
  .layout-title h2 { font-size:44px; }
  .sub { color:${t.hexMuted}; font-size:17px; line-height:1.55; margin:0 0 20px; max-width:58ch; }
  .highlight { margin:16px 0; padding:14px 18px; border-left:3px solid ${t.hexAccent}; background:rgba(122,184,255,.08); border-radius:8px; font-weight:500; }
  ul.ruled { margin:16px 0 0; padding:0; list-style:none; }
  ul.ruled li { padding:10px 0; border-top:1px solid ${t.hexBorder}; font-size:16px; line-height:1.6; }
  .metrics { display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:14px; margin-top:18px; }
  .m-card { padding:18px; border-radius:12px; border:1px solid ${t.hexBorder}; }
  .m-val { font-family:"JetBrains Mono",monospace; font-size:28px; font-weight:600; color:${t.hexAccent}; }
  .m-lbl { margin-top:6px; font-size:14px; color:${t.hexMuted}; line-height:1.45; }
  .cols { display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-top:16px; }
  .col-card { padding:18px; border-radius:12px; border:1px solid ${t.hexBorder}; }
  .col-card h4 { margin:0 0 10px; font-size:15px; color:${t.hexAccent}; }
  .col-card ul { margin:0; padding-left:18px; line-height:1.6; font-size:15px; }
  .steps { display:grid; gap:10px; margin-top:16px; }
  .step { display:flex; align-items:flex-start; gap:12px; padding:10px 14px; border-radius:10px; border:1px solid ${t.hexBorder}; }
  .step-num { display:inline-flex; align-items:center; justify-content:center; width:24px; height:24px; border-radius:999px; background:${t.hexAccent}; color:#08101c; font-family:"JetBrains Mono",monospace; font-size:12px; font-weight:600; flex-shrink:0; }
  .step p { margin:4px 0 0; font-size:14px; color:${t.hexMuted}; }
  .notes { margin-top:18px; padding-top:12px; border-top:1px solid ${t.hexBorder}; font-size:13px; color:${t.hexMuted}; }
  .slide-img { margin:14px 0; border-radius:12px; overflow:hidden; border:1px solid ${t.hexBorder}; max-width:460px; }
  .slide-img img { display:block; width:100%; max-height:240px; object-fit:cover; }
  .slide-img.is-logo { background:#fff; padding:12px; max-width:220px; }
  .slide-img.is-logo img { max-height:84px; object-fit:contain; }
  .slide-img figcaption, .g-item figcaption { padding:6px 10px; font-size:12px; color:${t.hexMuted}; }
  .gallery { display:grid; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:12px; margin-top:16px; }
  .g-item { margin:0; border-radius:10px; overflow:hidden; border:1px solid ${t.hexBorder}; }
  .g-item img { display:block; width:100%; height:160px; object-fit:cover; }
  @media print { body { background:#fff; color:#111; padding:0; } .slide { background:#fff; color:#111; border-color:#ddd; } }
</style>
</head>
<body>
<div class="deck">
${slidesHtml}
</div>
<script>
const slides = Array.from(document.querySelectorAll('.slide'));
let cur = 0;
document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight' || e.key === ' ') { cur = Math.min(slides.length - 1, cur + 1); slides[cur]?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  if (e.key === 'ArrowLeft') { cur = Math.max(0, cur - 1); slides[cur]?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
});
</script>
</body>
</html>`
}

function SlideStageBody({ slide, layout, theme, slideIndex }) {
  const hasSingleImg = Boolean(slide.imageUrl)
  const hasGallery = Array.isArray(slide.gallery) && slide.gallery.length > 0

  if (layout === 'title') {
    return (
      <div className={cn('my-auto py-4', hasSingleImg ? 'grid gap-5 md:grid-cols-[1.25fr_0.75fr] md:items-center' : 'flex flex-col justify-center')}>
        <div>
          <div className={cn('h-0.5 w-10 rounded-full', theme.accentLine)} />
          <h3 className="mt-4 max-w-[20ch] font-serif text-[1.85rem] font-medium leading-[1.12] tracking-[-0.02em] md:text-[2.35rem]">
            {slide.title}
          </h3>
          {slide.subtitle && (
            <p className={cn('mt-3 max-w-[46ch] text-[0.9375rem] leading-relaxed', theme.muted)}>
              {slide.subtitle}
            </p>
          )}
          {slide.highlight && (
            <div className={cn('mt-5 inline-flex max-w-lg rounded-lg border px-3.5 py-2 text-[0.8125rem] font-medium', theme.accentBg)}>
              {slide.highlight}
            </div>
          )}
          {Array.isArray(slide.bullets) && slide.bullets.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {slide.bullets.slice(0, 3).map((b, i) => (
                <span
                  key={i}
                  className={cn('rounded-md border px-2.5 py-1 text-[0.75rem]', theme.cardMuted, theme.muted)}
                >
                  {b}
                </span>
              ))}
            </div>
          )}
        </div>
        {hasSingleImg && (
          <SmartSlideImage
            url={slide.imageUrl}
            fallbackUrl={slide.imageFallbackUrl}
            alt={slide.imageAlt || slide.title}
            caption={slide.imageCaption}
            kind={slide.imageKind || 'logo'}
            theme={theme}
          />
        )}
      </div>
    )
  }

  if (layout === 'gallery') {
    const items = hasGallery
      ? slide.gallery.slice(0, 4)
      : hasSingleImg
        ? [{ url: slide.imageUrl, fallbackUrl: slide.imageFallbackUrl, alt: slide.imageAlt, caption: slide.imageCaption }]
        : []
    return (
      <div className="my-auto py-3">
        <h3 className="font-serif text-[1.35rem] font-medium leading-[1.16] tracking-[-0.015em] md:text-[1.65rem]">
          {slide.title}
        </h3>
        {slide.subtitle && (
          <p className={cn('mt-1 max-w-[56ch] text-[0.84rem]', theme.muted)}>{slide.subtitle}</p>
        )}
        {items.length > 0 && (
          <div className={cn('mt-4 grid gap-3', items.length === 1 ? 'grid-cols-1 max-w-md' : items.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3')}>
            {items.map((g, gi) => (
              <SmartSlideImage
                key={`${g.url}-${gi}`}
                url={g.url}
                fallbackUrl={g.fallbackUrl}
                alt={g.alt || g.caption || slide.title}
                caption={g.caption}
                kind="photo"
                theme={theme}
              />
            ))}
          </div>
        )}
        {Array.isArray(slide.bullets) && slide.bullets.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {slide.bullets.slice(0, 3).map((b, bi) => (
              <span key={bi} className={cn('rounded-lg border px-3 py-1 text-[0.78rem]', theme.card)}>
                {b}
              </span>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (layout === 'quote') {
    return (
      <div className="my-auto flex flex-col justify-center py-6">
        <div className={cn('border-l-2 pl-5 md:pl-7', theme.border)}>
          <h3 className="max-w-[26ch] font-serif text-[1.45rem] font-normal leading-[1.28] tracking-[-0.015em] md:text-[1.85rem]">
            “{slide.highlight || slide.title}”
          </h3>
          {(slide.subtitle || (slide.highlight && slide.title)) && (
            <p className={cn('mt-3 text-[0.875rem] font-medium', theme.accent)}>
              {slide.subtitle || slide.title}
            </p>
          )}
          {Array.isArray(slide.bullets) && slide.bullets.length > 0 && (
            <p className={cn('mt-2 max-w-[50ch] text-[0.84rem] leading-relaxed', theme.muted)}>
              {slide.bullets[0]}
            </p>
          )}
        </div>
      </div>
    )
  }

  if (layout === 'metrics') {
    const metrics = adaptSlideMetrics(slide)
    return (
      <div className="my-auto py-3">
        <h3 className="font-serif text-[1.4rem] font-medium leading-[1.18] tracking-[-0.015em] md:text-[1.7rem]">
          {slide.title}
        </h3>
        {slide.subtitle && (
          <p className={cn('mt-1.5 max-w-[52ch] text-[0.875rem]', theme.muted)}>{slide.subtitle}</p>
        )}
        <div className={cn('mt-5 grid gap-3', metrics.length <= 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3')}>
          {metrics.map((m, i) => (
            <div key={i} className={cn('rounded-xl border p-4', theme.card)}>
              <p className={cn('font-mono text-[1.6rem] font-semibold tabular-nums leading-none', theme.accent)}>
                {m.value}
              </p>
              <p className="mt-2.5 text-[0.84rem] font-medium leading-snug">{m.label}</p>
              {m.note && <p className={cn('mt-1 text-[0.75rem]', theme.muted)}>{m.note}</p>}
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (layout === 'compare') {
    const cmp = adaptSlideCompare(slide)
    return (
      <div className="my-auto py-3">
        <h3 className="font-serif text-[1.35rem] font-medium leading-[1.18] tracking-[-0.015em] md:text-[1.65rem]">
          {slide.title}
        </h3>
        {slide.subtitle && (
          <p className={cn('mt-1 text-[0.84rem]', theme.muted)}>{slide.subtitle}</p>
        )}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className={cn('rounded-xl border p-4', theme.card)}>
            <p className={cn('text-[0.8125rem] font-semibold', theme.accent)}>{cmp.left.heading}</p>
            <ul className="mt-2.5 space-y-2 text-[0.84rem] leading-relaxed">
              {cmp.left.points.map((pt, i) => (
                <li key={i} className={cn('border-t pt-2 first:border-t-0 first:pt-0', theme.rule)}>
                  {pt}
                </li>
              ))}
            </ul>
          </div>
          <div className={cn('rounded-xl border p-4', theme.cardMuted)}>
            <p className="text-[0.8125rem] font-semibold">{cmp.right.heading}</p>
            <ul className="mt-2.5 space-y-2 text-[0.84rem] leading-relaxed">
              {cmp.right.points.map((pt, i) => (
                <li key={i} className={cn('border-t pt-2 first:border-t-0 first:pt-0', theme.rule)}>
                  {pt}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    )
  }

  if (layout === 'timeline') {
    const steps = adaptSlideSteps(slide)
    return (
      <div className="my-auto py-3">
        <h3 className="font-serif text-[1.35rem] font-medium leading-[1.18] tracking-[-0.015em] md:text-[1.65rem]">
          {slide.title}
        </h3>
        {slide.subtitle && (
          <p className={cn('mt-1 text-[0.84rem]', theme.muted)}>{slide.subtitle}</p>
        )}
        <div className="mt-4 space-y-2">
          {steps.map((st, idx) => (
            <div key={idx} className={cn('flex items-start gap-3 rounded-xl border px-3.5 py-2.5', theme.card)}>
              <span
                className={cn(
                  'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[0.6875rem] font-semibold',
                  theme.accentBg
                )}
              >
                {idx + 1}
              </span>
              <div className="min-w-0">
                <p className="text-[0.84rem] font-medium leading-snug">{st.label}</p>
                {st.detail && <p className={cn('mt-0.5 text-[0.78rem]', theme.muted)}>{st.detail}</p>}
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (layout === 'split') {
    return (
      <div className="my-auto grid gap-5 py-3 md:grid-cols-[0.95fr_1.05fr] md:items-start">
        <div className="space-y-3">
          <h3 className="font-serif text-[1.45rem] font-medium leading-[1.15] tracking-[-0.015em] md:text-[1.75rem]">
            {slide.title}
          </h3>
          {slide.subtitle && (
            <p className={cn('text-[0.875rem] leading-relaxed', theme.muted)}>{slide.subtitle}</p>
          )}
          {slide.highlight && (
            <div className={cn('rounded-lg border px-3.5 py-2.5 text-[0.8125rem] font-medium leading-snug', theme.accentBg)}>
              {slide.highlight}
            </div>
          )}
          {hasSingleImg && (
            <SmartSlideImage
              url={slide.imageUrl}
              fallbackUrl={slide.imageFallbackUrl}
              alt={slide.imageAlt || slide.title}
              caption={slide.imageCaption}
              kind={slide.imageKind || 'photo'}
              theme={theme}
            />
          )}
        </div>
        <div className="space-y-2">
          {(slide.bullets || []).map((b, bi) => (
            <div key={bi} className={cn('rounded-xl border px-3.5 py-2.5 text-[0.84rem] leading-relaxed', theme.card)}>
              {b}
            </div>
          ))}
        </div>
      </div>
    )
  }

  // 'editorial' or 'summary'
  return (
    <div className={cn('my-auto py-3', hasSingleImg && 'grid gap-5 md:grid-cols-[1.2fr_0.8fr] md:items-start')}>
      <div>
        <div className="flex flex-col gap-1">
          <h3 className="font-serif text-[1.4rem] font-medium leading-[1.16] tracking-[-0.015em] md:text-[1.75rem]">
            {slide.title}
          </h3>
          {slide.subtitle && (
            <p className={cn('max-w-[56ch] text-[0.875rem] leading-relaxed', theme.muted)}>
              {slide.subtitle}
            </p>
          )}
        </div>

        {slide.highlight && (
          <div className={cn('mt-4 rounded-lg border-l-2 px-4 py-2.5 text-[0.84rem] font-medium', theme.accentBg)}>
            {slide.highlight}
          </div>
        )}

        {Array.isArray(slide.bullets) && slide.bullets.length > 0 && (
          <ul className={cn('mt-4 divide-y border-t', theme.rule)}>
            {slide.bullets.map((b, bi) => (
              <li key={bi} className={cn('flex items-baseline gap-3 py-2.5 text-[0.875rem] leading-relaxed', theme.rule)}>
                <span className={cn('font-mono text-[0.72rem] tabular-nums', theme.accent)}>
                  {String(slideIndex + 1)}.{bi + 1}
                </span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {hasSingleImg && (
        <SmartSlideImage
          url={slide.imageUrl}
          fallbackUrl={slide.imageFallbackUrl}
          alt={slide.imageAlt || slide.title}
          caption={slide.imageCaption}
          kind={slide.imageKind || 'photo'}
          theme={theme}
        />
      )}
    </div>
  )
}

export function PresentationView({ artifact, onAskOcita }) {
  const activeSessionId = useAppStore((s) => s.activeId)
  const updateArtifact = useAppStore((s) => s.updateArtifact)

  const [slidesState, setSlidesState] = React.useState(artifact?.slides ?? [])
  const [index, setIndex] = React.useState(0)
  const [themeKey, setThemeKey] = React.useState(artifact?.theme || 'midnight')
  const [gridOpen, setGridOpen] = React.useState(false)
  const [notesOpen, setNotesOpen] = React.useState(true)
  const [elapsedSec, setElapsedSec] = React.useState(0)
  const stageRef = React.useRef(null)

  React.useEffect(() => {
    setSlidesState(artifact?.slides ?? [])
    setIndex(0)
    setGridOpen(false)
    setThemeKey(artifact?.theme || 'midnight')
    setElapsedSec(0)
  }, [artifact?.id, artifact?.theme])

  React.useEffect(() => {
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [artifact?.id])

  const safeIndex = Math.min(index, Math.max(0, slidesState.length - 1))
  const slide = slidesState[safeIndex]
  const activeLayout = slide ? normalizeLayout(slide.layout, safeIndex) : 'split'
  const theme = SLIDE_THEMES[themeKey] || SLIDE_THEMES.midnight

  const prev = React.useCallback(() => setIndex((i) => Math.max(0, i - 1)), [])
  const next = React.useCallback(
    () => setIndex((i) => Math.min(slidesState.length - 1, i + 1)),
    [slidesState.length]
  )

  const setSlideLayout = (layoutId) => {
    if (!slide) return
    const updated = slidesState.map((s, i) => (i === safeIndex ? { ...s, layout: layoutId } : s))
    setSlidesState(updated)
    if (activeSessionId && artifact?.id) {
      updateArtifact(activeSessionId, artifact.id, {
        ...artifact,
        theme: themeKey,
        slides: updated,
      })
    }
  }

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

  const timerClock = `${String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:${String(elapsedSec % 60).padStart(2, '0')}`

  return (
    <div
      className="flex h-full flex-col outline-none"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return
        if (e.key === 'ArrowLeft') prev()
        if (e.key === 'ArrowRight') next()
        if (e.key.toLowerCase() === 'g') setGridOpen((v) => !v)
        if (e.key.toLowerCase() === 'n') setNotesOpen((v) => !v)
      }}
    >
      {/* Top Studio Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))]/50 px-3.5 py-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[0.75rem] tabular-nums text-soft">
            {safeIndex + 1} / {slidesState.length}
          </span>
          <span className="inline-flex items-center gap-1 rounded border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--card))] px-1.5 py-0.5 font-mono text-[0.6875rem] tabular-nums text-muted-ink">
            <Clock className="h-3 w-3" />
            {timerClock}
          </span>
          <div className="ml-1 flex items-center gap-1.5" aria-label="Slide theme">
            {Object.entries(SLIDE_THEMES).map(([key, t]) => (
              <button
                key={key}
                type="button"
                onClick={() => setThemeKey(key)}
                title={t.label}
                aria-label={`${t.label} slide theme`}
                className={cn(
                  'h-3.5 w-3.5 rounded-full border transition-transform',
                  themeKey === key
                    ? 'scale-110 border-[hsl(var(--ink))] ring-2 ring-[hsl(var(--accent))]/40'
                    : 'border-transparent opacity-75 hover:opacity-100'
                )}
                style={{ backgroundColor: t.dot }}
              />
            ))}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setGridOpen((v) => !v)}
            data-active={gridOpen}
            className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 text-[0.75rem] text-soft transition-colors hover:bg-[hsl(var(--ink))]/[0.06] hover:text-ink data-[active=true]:bg-[hsl(var(--ink))]/[0.08] data-[active=true]:text-ink"
          >
            <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Overview</span>
          </button>
          <button
            type="button"
            onClick={() => setNotesOpen((v) => !v)}
            data-active={notesOpen}
            className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 text-[0.75rem] text-soft transition-colors hover:bg-[hsl(var(--ink))]/[0.06] hover:text-ink data-[active=true]:bg-[hsl(var(--ink))]/[0.08] data-[active=true]:text-ink"
          >
            <StickyNote className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Notes</span>
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            title="Present fullscreen"
            aria-label="Present fullscreen"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-soft transition-colors hover:bg-[hsl(var(--ink))]/[0.06] hover:text-ink"
          >
            <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>
        </div>
      </div>

      {/* Smart Layout Switcher Bar */}
      {!gridOpen && (
        <div className="flex items-center gap-1 overflow-x-auto border-b border-[hsl(var(--ink))]/[0.07] px-3.5 py-1.5">
          <span className="mr-1 shrink-0 text-[0.6875rem] font-medium text-muted-ink">Layout</span>
          {LAYOUT_OPTIONS.map((opt) => {
            const Icon = opt.icon
            const isAct = activeLayout === opt.id || (opt.id === 'editorial' && activeLayout === 'summary')
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSlideLayout(opt.id)}
                className={cn(
                  'inline-flex h-6 shrink-0 items-center gap-1 rounded-md px-2 text-[0.72rem] transition-colors',
                  isAct
                    ? 'bg-[hsl(var(--accent))]/14 font-medium text-[hsl(var(--accent))]'
                    : 'text-soft hover:bg-[hsl(var(--ink))]/[0.05] hover:text-ink'
                )}
              >
                <Icon className="h-3 w-3" />
                <span>{opt.label}</span>
              </button>
            )
          })}
        </div>
      )}

      {/* Stage or Overview Grid */}
      <div className="overlay-scroll flex-1 overflow-y-auto p-3.5 md:p-5">
        {gridOpen ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {slidesState.map((s, i) => (
              <button
                key={s.id || i}
                type="button"
                onClick={() => {
                  setIndex(i)
                  setGridOpen(false)
                }}
                className={cn(
                  'rounded-xl border p-4 text-left transition-colors',
                  theme.bg,
                  i === safeIndex
                    ? 'border-[hsl(var(--accent))] ring-2 ring-[hsl(var(--accent))]/30'
                    : cn(theme.border, 'opacity-90 hover:opacity-100')
                )}
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[0.6875rem]">
                  <span className={theme.accent}>{normalizeLayout(s.layout, i)}</span>
                  <span className={theme.muted}>{i + 1}</span>
                </div>
                <p className="mt-2 line-clamp-2 font-serif text-[1.05rem] font-medium leading-snug">
                  {s.title}
                </p>
                {s.bullets?.[0] && (
                  <p className={cn('mt-1.5 line-clamp-2 text-[0.75rem]', theme.muted)}>
                    {s.bullets[0]}
                  </p>
                )}
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-3.5">
            <div
              ref={stageRef}
              className={cn(
                'relative flex min-h-[320px] flex-col justify-between rounded-xl border p-6 shadow-lift md:aspect-[16/10] md:p-8',
                theme.bg,
                theme.border
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={cn('text-[0.75rem] font-medium', theme.muted)}>
                  {slide.kicker || artifact.title}
                </span>
                <span className={cn('font-mono text-[0.72rem] tabular-nums', theme.muted)}>
                  {String(safeIndex + 1).padStart(2, '0')} / {String(slidesState.length).padStart(2, '0')}
                </span>
              </div>

              <SlideStageBody
                slide={slide}
                layout={activeLayout}
                theme={theme}
                slideIndex={safeIndex}
              />

              <div className="flex items-center justify-between gap-3 pt-2">
                <div className="flex flex-1 items-center gap-1.5">
                  {slidesState.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setIndex(i)}
                      aria-label={`Go to slide ${i + 1}`}
                      className={cn(
                        'h-1 flex-1 rounded-full transition-opacity',
                        i === safeIndex ? 'opacity-100' : 'opacity-20 hover:opacity-45',
                        theme.accentLine
                      )}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Filmstrip Thumbnails */}
            {slidesState.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {slidesState.map((s, i) => {
                  const isAct = i === safeIndex
                  return (
                    <button
                      key={s.id || i}
                      type="button"
                      onClick={() => setIndex(i)}
                      className={cn(
                        'w-36 shrink-0 rounded-lg border p-2 text-left transition-colors',
                        theme.bg,
                        isAct
                          ? 'border-[hsl(var(--accent))] ring-1 ring-[hsl(var(--accent))]/40'
                          : cn(theme.border, 'opacity-80 hover:opacity-100')
                      )}
                    >
                      <div className="flex items-center justify-between font-mono text-[0.65rem]">
                        <span className={theme.accent}>{i + 1}</span>
                        <span className={theme.muted}>{normalizeLayout(s.layout, i)}</span>
                      </div>
                      <p className="mt-1 truncate text-[0.74rem] font-medium">{s.title}</p>
                    </button>
                  )
                })}
              </div>
            )}

            {notesOpen && slide.speakerNotes && (
              <div className="rounded-xl border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))] p-3.5">
                <p className="text-[0.72rem] font-medium text-muted-ink">Speaker notes</p>
                <p className="mt-1 text-[0.84rem] leading-relaxed text-soft">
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
            disabled={safeIndex === slidesState.length - 1}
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
