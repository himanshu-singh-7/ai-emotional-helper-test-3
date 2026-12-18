export const VIDEO_WIDTH = 1280
export const VIDEO_HEIGHT = 720

export const VIDEO_THEMES = {
  midnight: {
    label: 'Midnight Studio',
    dot: '#60a5fa',
    bg: '#0b101b',
    bgGlow: 'rgba(96, 165, 250, 0.14)',
    surface: '#141c2e',
    border: 'rgba(148, 163, 184, 0.22)',
    ink: '#f1f5f9',
    muted: '#94a3b8',
    accent: '#60a5fa',
    accent2: '#38bdf8',
    green: '#34d399',
    amber: '#fbbf24',
    rose: '#fb7185',
    purple: '#a78bfa',
    grid: 'rgba(148, 163, 184, 0.14)',
  },
  chalkboard: {
    label: '3B1B Chalkboard',
    dot: '#34d399',
    bg: '#0d1514',
    bgGlow: 'rgba(52, 211, 153, 0.12)',
    surface: '#13221f',
    border: 'rgba(167, 243, 208, 0.2)',
    ink: '#ecfdf5',
    muted: '#8fb3a8',
    accent: '#5eead4',
    accent2: '#38bdf8',
    green: '#4ade80',
    amber: '#fcd34d',
    rose: '#fda4af',
    purple: '#c4b5fd',
    grid: 'rgba(94, 234, 212, 0.13)',
  },
  porcelain: {
    label: 'Daylight Paper',
    dot: '#2563eb',
    bg: '#faf8f3',
    bgGlow: 'rgba(37, 99, 235, 0.08)',
    surface: '#ffffff',
    border: 'rgba(23, 32, 48, 0.14)',
    ink: '#172030',
    muted: '#64748b',
    accent: '#2563eb',
    accent2: '#0284c7',
    green: '#059669',
    amber: '#d97706',
    rose: '#e11d48',
    purple: '#7c3aed',
    grid: 'rgba(23, 32, 48, 0.09)',
  },
  warm: {
    label: 'Warm Lamp',
    dot: '#f59e0b',
    bg: '#16120e',
    bgGlow: 'rgba(245, 158, 11, 0.12)',
    surface: '#221b15',
    border: 'rgba(242, 178, 99, 0.2)',
    ink: '#faf3eb',
    muted: '#b9aa99',
    accent: '#f59e0b',
    accent2: '#fb923c',
    green: '#4ade80',
    amber: '#fcd34d',
    rose: '#fb7185',
    purple: '#c084fc',
    grid: 'rgba(242, 178, 99, 0.12)',
  },
}

export function buildSceneTimeline(scenes = []) {
  let cursor = 0
  const list = (Array.isArray(scenes) ? scenes : []).map((s, index) => {
    const rawDur = Number(s?.duration)
    const duration = Number.isFinite(rawDur) && rawDur > 0 ? Math.max(2, Math.min(60, rawDur)) : 5
    const start = cursor
    const end = start + duration
    cursor = end
    return {
      id: String(s?.id || `s${index + 1}`),
      title: String(s?.title || `Scene ${index + 1}`),
      caption: String(s?.caption || ''),
      duration,
      start,
      end,
      index,
      layout: typeof s?.layout === 'string' ? s.layout : '',
      imageUrl: typeof s?.imageUrl === 'string' ? s.imageUrl : '',
      imageKind: typeof s?.imageKind === 'string' ? s.imageKind : '',
      imageCaption: typeof s?.imageCaption === 'string' ? s.imageCaption : '',
      imageFallbackUrl: typeof s?.imageFallbackUrl === 'string' ? s.imageFallbackUrl : '',
      highlights: Array.isArray(s?.highlights) ? s.highlights : undefined,
      stats: Array.isArray(s?.stats) ? s.stats : undefined,
    }
  })

  if (list.length === 0) {
    list.push({
      id: 's1',
      title: 'Visual Walkthrough',
      caption: '',
      duration: 6,
      start: 0,
      end: 6,
      index: 0,
    })
    cursor = 6
  }

  return { scenes: list, totalDuration: cursor }
}

export function resolveSceneAtTime(timeline, timeSeconds) {
  const { scenes, totalDuration } = timeline
  const t = Math.max(0, Math.min(totalDuration, Number(timeSeconds) || 0))
  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i]
    if (t < s.end || i === scenes.length - 1) {
      const st = Math.max(0, Math.min(s.duration, t - s.start))
      const sp = s.duration > 0 ? Math.max(0, Math.min(1, st / s.duration)) : 1
      return {
        t,
        duration: totalDuration,
        progress: totalDuration > 0 ? t / totalDuration : 1,
        sceneIndex: i,
        sceneId: s.id,
        scene: s,
        st,
        sp,
      }
    }
  }
  const last = scenes[scenes.length - 1]
  return {
    t: totalDuration,
    duration: totalDuration,
    progress: 1,
    sceneIndex: scenes.length - 1,
    sceneId: last.id,
    scene: last,
    st: last.duration,
    sp: 1,
  }
}

const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v))
const lerp = (a, b, t) => a + (b - a) * t
const ease = (t) => {
  const x = clamp(t)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3)
const easeIn = (t) => Math.pow(clamp(t), 3)
const spring = (t) => {
  const x = clamp(t)
  if (x === 0 || x === 1) return x
  return 1 - Math.exp(-6 * x) * Math.cos(10 * x)
}
const dampSpring = (t, damping = 0.72) => {
  const x = clamp(t)
  if (x === 0 || x === 1) return x
  const decay = 4.5 + damping * 5
  const freq = Math.max(4, 15 * (1 - damping * 0.55))
  return clamp(1 - Math.exp(-decay * x) * Math.cos(freq * x), 0, 1.18)
}
const expoOut = (t) => {
  const x = clamp(t)
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x)
}
const power4Out = (t) => 1 - Math.pow(1 - clamp(t), 4)
const power2InOut = (t) => {
  const x = clamp(t)
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2
}
const power3In = (t) => Math.pow(clamp(t), 3)
const sub = (p, startFrac = 0, endFrac = 1) => {
  if (endFrac <= startFrac) return p >= endFrac ? 1 : 0
  return clamp((p - startFrac) / (endFrac - startFrac))
}

function roundRectPath(ctx, x, y, w, h, r = 12) {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

function wrapTextLines(ctx, str, maxWidth) {
  const paragraphs = String(str ?? '').split('\n')
  const lines = []
  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean)
    if (!words.length) {
      lines.push('')
      continue
    }
    let current = words[0]
    for (let i = 1; i < words.length; i++) {
      const next = `${current} ${words[i]}`
      if (ctx.measureText(next).width <= maxWidth) {
        current = next
      } else {
        lines.push(current)
        current = words[i]
      }
    }
    lines.push(current)
  }
  return lines
}

const FONT_SANS = '"Plus Jakarta Sans", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
const FONT_SERIF = '"Newsreader", Georgia, serif'
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace'

const VIDEO_IMAGE_CACHE = new Map()
const VIDEO_IMAGE_LISTENERS = new Set()

export function onVideoImageLoaded(fn) {
  if (typeof fn !== 'function') return () => {}
  VIDEO_IMAGE_LISTENERS.add(fn)
  return () => VIDEO_IMAGE_LISTENERS.delete(fn)
}

function notifyVideoImageListeners() {
  for (const fn of VIDEO_IMAGE_LISTENERS) {
    try {
      fn()
    } catch {
      /* ignore listener errors */
    }
  }
}

export function resolveVideoMediaSrc(rawUrl, fallbackUrl = '') {
  const s = String(rawUrl || '').trim()
  if (!s) return ''
  if (s.startsWith('data:') || s.startsWith('blob:') || s.startsWith('/api/media')) return s
  if (!/^https?:\/\//i.test(s)) return s
  if (typeof window !== 'undefined' && window.location && /^https?:$/i.test(window.location.protocol)) {
    const fb = fallbackUrl && /^https?:\/\//i.test(fallbackUrl) ? `&fallback=${encodeURIComponent(fallbackUrl)}` : ''
    return `/api/media?url=${encodeURIComponent(s)}${fb}`
  }
  return s
}

function loadCachedImageEntry(rawUrl, fallbackUrl = '') {
  const key = String(rawUrl || '').trim()
  if (!key || typeof Image === 'undefined') {
    return { status: 'unavailable', el: null }
  }
  const existing = VIDEO_IMAGE_CACHE.get(key)
  if (existing) return existing

  const entry = { status: 'loading', el: null }
  VIDEO_IMAGE_CACHE.set(key, entry)

  const img = new Image()
  img.crossOrigin = 'anonymous'
  const src = resolveVideoMediaSrc(key, fallbackUrl)

  img.onload = () => {
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      entry.status = 'loaded'
      entry.el = img
    } else {
      entry.status = 'error'
    }
    notifyVideoImageListeners()
  }

  img.onerror = () => {
    // If proxy failed on standalone export, try direct URL or fallback once
    if (fallbackUrl && img.src !== fallbackUrl && !entry.triedFallback) {
      entry.triedFallback = true
      img.src = resolveVideoMediaSrc(fallbackUrl)
      return
    }
    if (img.crossOrigin && !entry.retriedDirect) {
      entry.retriedDirect = true
      img.crossOrigin = null
      img.src = key
      return
    }
    entry.status = 'error'
    notifyVideoImageListeners()
  }

  img.src = src
  return entry
}

export function preloadVideoImages(images = []) {
  if (!Array.isArray(images) || typeof Image === 'undefined') return
  for (const item of images) {
    const u = typeof item === 'string' ? item : item?.url
    const fb = typeof item === 'object' ? item?.fallbackUrl || '' : ''
    if (u) loadCachedImageEntry(u, fb)
  }
}

export function createVideoApi({
  ctx,
  timing,
  themeKey = 'midnight',
  subject = '',
  images = [],
  fps = 30,
  onSfx,
}) {
  const baseColors = VIDEO_THEMES[themeKey] || VIDEO_THEMES.midnight
  const colors = {
    ...baseColors,
    text: baseColors.ink,
    primary: baseColors.accent,
    secondary: baseColors.accent2,
    card: baseColors.surface,
    mutedText: baseColors.muted,
  }
  const safeFps = fps === 60 ? 60 : 30
  let usedImageCount = 0

  const api = {
    t: timing.t,
    time: timing.t,
    duration: timing.duration,
    progress: timing.progress,
    fps: safeFps,
    frame: Math.round(timing.t * safeFps),
    totalFrames: Math.max(1, Math.round(timing.duration * safeFps)),
    sceneFrame: Math.round(timing.st * safeFps),
    sceneIndex: timing.sceneIndex,
    sceneId: timing.sceneId,
    scene: timing.scene,
    st: timing.st,
    sp: timing.sp,
    sceneProgress: timing.sp,
    subject,
    images: Array.isArray(images) ? images : [],
    W: VIDEO_WIDTH,
    H: VIDEO_HEIGHT,
    cx: VIDEO_WIDTH / 2,
    cy: VIDEO_HEIGHT / 2,
    fonts: {
      sans: FONT_SANS,
      serif: FONT_SERIF,
      mono: FONT_MONO,
    },
    colors,
    clamp,
    lerp,
    ease,
    easeOut,
    easeIn,
    spring,
    dampSpring,
    expoOut,
    power4Out,
    power2InOut,
    power3In,
    sub,
    _getUsedImages: () => usedImageCount,

    sfx(type = 'pop', cueId = '') {
      if (typeof onSfx === 'function') {
        const key = cueId ? `${timing.sceneId}:${cueId}` : `${timing.sceneId}:${type}`
        onSfx(type, key)
      }
    },

    camera(opts = {}, drawFn) {
      if (typeof opts === 'function') {
        drawFn = opts
        opts = {}
      }
      if (typeof drawFn !== 'function') return
      const {
        zoom = 1,
        panX = 0,
        panY = 0,
        focusX = VIDEO_WIDTH / 2,
        focusY = VIDEO_HEIGHT / 2,
      } = opts || {}
      ctx.save()
      ctx.translate(focusX + panX, focusY + panY)
      if (zoom !== 1 && typeof ctx.scale === 'function') {
        ctx.scale(zoom, zoom)
      }
      ctx.translate(-focusX, -focusY)
      try {
        drawFn()
      } finally {
        ctx.restore()
      }
    },

    layer(opts = {}, drawFn) {
      if (typeof opts === 'function') {
        drawFn = opts
        opts = {}
      }
      if (typeof drawFn !== 'function') return
      const {
        alpha = 1,
        x = 0,
        y = 0,
        scale = 1,
        rotate = 0,
        originX = VIDEO_WIDTH / 2,
        originY = VIDEO_HEIGHT / 2,
      } = opts || {}
      const a = clamp(alpha)
      if (a <= 0.001) return
      ctx.save()
      ctx.globalAlpha *= a
      if (x !== 0 || y !== 0 || scale !== 1 || rotate !== 0) {
        ctx.translate(originX + x, originY + y)
        if (rotate !== 0) ctx.rotate(rotate)
        if (scale !== 1 && typeof ctx.scale === 'function') ctx.scale(scale, scale)
        ctx.translate(-originX, -originY)
      }
      try {
        drawFn()
      } finally {
        ctx.restore()
      }
    },

    clear(bgColor) {
      ctx.save()
      ctx.fillStyle = bgColor || colors.bg
      ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT)
      const grad = ctx.createRadialGradient(
        VIDEO_WIDTH * 0.5,
        VIDEO_HEIGHT * 0.28,
        40,
        VIDEO_WIDTH * 0.5,
        VIDEO_HEIGHT * 0.45,
        VIDEO_WIDTH * 0.72
      )
      grad.addColorStop(0, colors.bgGlow)
      grad.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT)
      ctx.restore()
    },

    grid(step = 64, alpha = 0.08) {
      const spacing = Number(step)
      if (!Number.isFinite(spacing) || spacing <= 0) return
      const a = Number(alpha)
      ctx.save()
      ctx.globalAlpha *= clamp((Number.isFinite(a) ? a : 0.08) * 7, 0, 1)
      ctx.strokeStyle = colors.grid
      ctx.lineWidth = 1
      ctx.beginPath()
      for (let x = spacing; x < VIDEO_WIDTH; x += spacing) {
        ctx.moveTo(x + 0.5, 0)
        ctx.lineTo(x + 0.5, VIDEO_HEIGHT)
      }
      for (let y = spacing; y < VIDEO_HEIGHT; y += spacing) {
        ctx.moveTo(0, y + 0.5)
        ctx.lineTo(VIDEO_WIDTH, y + 0.5)
      }
      ctx.stroke()
      ctx.restore()
    },

    text(str, x, y, opts = {}) {
      const {
        size = 24,
        color = colors.ink,
        align = 'left',
        baseline = 'alphabetic',
        weight = '500',
        font = FONT_SANS,
        maxWidth,
        lineHeight = 1.38,
        alpha = 1,
      } = opts
      ctx.save()
      ctx.globalAlpha *= clamp(alpha)
      ctx.fillStyle = color
      ctx.font = `${weight} ${size}px ${font}`
      ctx.textAlign = align
      ctx.textBaseline = baseline
      if (maxWidth && maxWidth > 0) {
        const lines = wrapTextLines(ctx, str, maxWidth)
        const step = size * lineHeight
        lines.forEach((line, i) => {
          ctx.fillText(line, x, y + i * step)
        })
      } else {
        ctx.fillText(String(str ?? ''), x, y)
      }
      ctx.restore()
    },

    kineticText(str, x, y, opts = {}) {
      const {
        progress = 1,
        stagger = 0.08,
        size = 34,
        color = colors.ink,
        align = 'center',
        weight = '600',
        font = FONT_SANS,
        lineHeight = 1.28,
        alpha = 1,
      } = opts
      const words = String(str ?? '').trim().split(/\s+/).filter(Boolean)
      if (words.length === 0) return
      ctx.save()
      ctx.font = `${weight} ${size}px ${font}`
      const spaceW = ctx.measureText(' ').width
      const widths = words.map((w) => ctx.measureText(w).width)
      const totalW = widths.reduce((acc, w) => acc + w, 0) + spaceW * Math.max(0, words.length - 1)
      let cursorX = align === 'center' ? x - totalW / 2 : align === 'right' ? x - totalW : x
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = color
      const span = Math.max(0.22, 1 - stagger * Math.max(0, words.length - 1))
      words.forEach((word, idx) => {
        const start = Math.min(0.85, idx * stagger)
        const wp = easeOut(sub(progress, start, Math.min(1, start + span)))
        const offsetY = (1 - wp) * (size * 0.42)
        ctx.globalAlpha = clamp(alpha) * wp
        ctx.fillText(word, cursorX, y + offsetY)
        cursorX += widths[idx] + spaceW
      })
      ctx.restore()
    },

    kicker(label, x, y, opts = {}) {
      const { color = colors.accent, alpha = 1, align = 'center' } = opts
      const text = String(label ?? '')
      if (!text) return
      ctx.save()
      ctx.globalAlpha *= clamp(alpha)
      ctx.font = `500 13px ${FONT_MONO}`
      const textW = ctx.measureText(text).width
      const boxW = textW + 24
      const bx = align === 'center' ? x - boxW / 2 : align === 'right' ? x - boxW : x
      roundRectPath(ctx, bx, y - 13, boxW, 26, 6)
      ctx.fillStyle = colors.surface
      ctx.fill()
      ctx.strokeStyle = colors.border
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.fillStyle = color
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, bx + boxW / 2, y + 0.5)
      ctx.restore()
    },

    counter(from, to, x, y, opts = {}) {
      const {
        progress = 1,
        decimals = 0,
        prefix = '',
        suffix = '',
        size = 52,
        color = colors.ink,
        align = 'center',
        label = '',
        alpha = 1,
      } = opts
      const p = easeOut(clamp(progress))
      const raw = lerp(Number(from) || 0, Number(to) || 0, p)
      const factor = Math.pow(10, decimals)
      const val = (Math.round(raw * factor) / factor).toFixed(decimals)
      api.text(`${prefix}${val}${suffix}`, x, y, {
        size,
        weight: '600',
        font: FONT_MONO,
        color,
        align,
        baseline: 'middle',
        alpha,
      })
      if (label) {
        api.text(label, x, y + size * 0.65, {
          size: 16,
          weight: '500',
          font: FONT_SANS,
          color: colors.muted,
          align,
          baseline: 'middle',
          alpha: alpha * 0.9,
        })
      }
    },

    title(heading, subtitle = '', alpha = 1, opts = {}) {
      const a = clamp(alpha)
      const slideY = (1 - easeOut(a)) * 12
      const { kickerText = '', serif = false } = opts
      if (kickerText) {
        api.kicker(kickerText, VIDEO_WIDTH / 2, 34 + slideY, { alpha: a })
      }
      api.text(heading, VIDEO_WIDTH / 2, (kickerText ? 76 : 68) + slideY, {
        size: serif ? 42 : 36,
        weight: serif ? '500' : '700',
        font: serif ? FONT_SERIF : FONT_SANS,
        color: colors.ink,
        align: 'center',
        baseline: 'middle',
        alpha: a,
      })
      if (subtitle) {
        api.text(subtitle, VIDEO_WIDTH / 2, (kickerText ? 116 : 108) + slideY, {
          size: 19,
          weight: '400',
          font: FONT_SANS,
          color: colors.muted,
          align: 'center',
          baseline: 'middle',
          alpha: a * 0.92,
        })
      }
    },

    badge(label, x, y, color = colors.accent, alpha = 1) {
      ctx.save()
      ctx.globalAlpha *= clamp(alpha)
      ctx.font = '600 14px ui-monospace, SFMono-Regular, Menlo, monospace'
      const padX = 14
      const w = ctx.measureText(String(label)).width + padX * 2
      const h = 28
      roundRectPath(ctx, x - w / 2, y - h / 2, w, h, 999)
      ctx.fillStyle = colors.surface
      ctx.fill()
      ctx.strokeStyle = color
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.fillStyle = color
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(label), x, y + 0.5)
      ctx.restore()
    },

    card(x, y, w, h, opts = {}) {
      const { fill = colors.surface, stroke = colors.border, radius = 16, alpha = 1, width = 1.5 } = opts
      ctx.save()
      ctx.globalAlpha *= clamp(alpha)
      roundRectPath(ctx, x, y, w, h, radius)
      if (fill) {
        ctx.fillStyle = fill
        ctx.fill()
      }
      if (stroke) {
        ctx.strokeStyle = stroke
        ctx.lineWidth = width
        ctx.stroke()
      }
      ctx.restore()
    },

    rect(x, y, w, h, opts = {}) {
      const {
        fill = null,
        stroke = colors.accent,
        width = 2,
        radius = 10,
        alpha = 1,
        label,
        labelColor = colors.ink,
        labelSize = 18,
      } = opts
      ctx.save()
      ctx.globalAlpha *= clamp(alpha)
      roundRectPath(ctx, x, y, w, h, radius)
      if (fill) {
        ctx.fillStyle = fill
        ctx.fill()
      }
      if (stroke && width > 0) {
        ctx.strokeStyle = stroke
        ctx.lineWidth = width
        ctx.stroke()
      }
      if (label !== undefined && label !== '') {
        ctx.fillStyle = labelColor
        ctx.font = `600 ${labelSize}px system-ui, -apple-system, sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(String(label), x + w / 2, y + h / 2)
      }
      ctx.restore()
    },

    circle(x, y, r, opts = {}) {
      const {
        fill = null,
        stroke = colors.accent,
        width = 2.5,
        progress = 1,
        alpha = 1,
        label,
        labelColor = colors.ink,
        labelSize = 18,
      } = opts
      const p = clamp(progress)
      if (p <= 0 || r <= 0) return
      ctx.save()
      ctx.globalAlpha *= clamp(alpha)
      ctx.beginPath()
      ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p)
      if (fill && p > 0.98) {
        ctx.fillStyle = fill
        ctx.fill()
      }
      if (stroke && width > 0) {
        ctx.strokeStyle = stroke
        ctx.lineWidth = width
        ctx.stroke()
      }
      if (label !== undefined && label !== '') {
        ctx.fillStyle = labelColor
        ctx.font = `600 ${labelSize}px system-ui, -apple-system, sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(String(label), x, y + 0.5)
      }
      ctx.restore()
    },

    line(x1, y1, x2, y2, opts = {}) {
      const { color = colors.ink, width = 2.5, progress = 1, dashed = false, alpha = 1 } = opts
      const p = clamp(progress)
      if (p <= 0) return
      ctx.save()
      ctx.globalAlpha *= clamp(alpha)
      ctx.strokeStyle = color
      ctx.lineWidth = width
      ctx.lineCap = 'round'
      if (dashed) ctx.setLineDash([8, 6])
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(lerp(x1, x2, p), lerp(y1, y2, p))
      ctx.stroke()
      ctx.restore()
    },

    arrow(x1, y1, x2, y2, opts = {}) {
      const {
        color = colors.accent,
        width = 2.5,
        headSize = 11,
        progress = 1,
        dashed = false,
        label = '',
        alpha = 1,
      } = opts
      const p = clamp(progress)
      if (p <= 0) return
      const tx = lerp(x1, x2, p)
      const ty = lerp(y1, y2, p)
      const angle = Math.atan2(y2 - y1, x2 - x1)
      ctx.save()
      ctx.globalAlpha *= clamp(alpha)
      ctx.strokeStyle = color
      ctx.fillStyle = color
      ctx.lineWidth = width
      ctx.lineCap = 'round'
      if (dashed) ctx.setLineDash([8, 6])
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(tx, ty)
      ctx.stroke()
      if (p > 0.15) {
        ctx.setLineDash([])
        ctx.beginPath()
        ctx.moveTo(tx, ty)
        ctx.lineTo(tx - headSize * Math.cos(angle - Math.PI / 6), ty - headSize * Math.sin(angle - Math.PI / 6))
        ctx.lineTo(tx - headSize * Math.cos(angle + Math.PI / 6), ty - headSize * Math.sin(angle + Math.PI / 6))
        ctx.closePath()
        ctx.fill()
      }
      if (label && p > 0.5) {
        ctx.font = '500 15px system-ui, -apple-system, sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'bottom'
        ctx.fillText(String(label), (x1 + tx) / 2, (y1 + ty) / 2 - 8)
      }
      ctx.restore()
    },

    formula(str, x, y, opts = {}) {
      const { color = colors.amber, size = 24, alpha = 1 } = opts
      ctx.save()
      ctx.globalAlpha *= clamp(alpha)
      ctx.font = `600 ${size}px ui-monospace, SFMono-Regular, Menlo, monospace`
      const text = String(str ?? '')
      const w = Math.max(120, ctx.measureText(text).width + 44)
      const h = size + 26
      roundRectPath(ctx, x - w / 2, y - h / 2, w, h, 12)
      ctx.fillStyle = colors.surface
      ctx.fill()
      ctx.strokeStyle = color
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.fillStyle = color
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, x, y + 1)
      ctx.restore()
    },

    axes(x, y, w, h, opts = {}) {
      const { xMin = 0, xMax = 10, yMin = 0, yMax = 10, xLabel = 'x', yLabel = 'y', alpha = 1 } = opts
      ctx.save()
      ctx.globalAlpha *= clamp(alpha)
      ctx.strokeStyle = colors.muted
      ctx.lineWidth = 1.5
      // X-axis at bottom, Y-axis at left
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x, y + h)
      ctx.lineTo(x + w, y + h)
      ctx.stroke()

      ctx.fillStyle = colors.muted
      ctx.font = '500 14px ui-monospace, SFMono-Regular, Menlo, monospace'
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(yMax), x - 10, y + 6)
      ctx.fillText(String(yMin), x - 10, y + h - 4)

      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      ctx.fillText(String(xMin), x + 4, y + h + 10)
      ctx.fillText(String(xMax), x + w - 4, y + h + 10)

      if (xLabel) {
        ctx.fillStyle = colors.ink
        ctx.fillText(String(xLabel), x + w / 2, y + h + 14)
      }
      if (yLabel) {
        ctx.save()
        ctx.translate(x - 34, y + h / 2)
        ctx.rotate(-Math.PI / 2)
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = colors.ink
        ctx.fillText(String(yLabel), 0, 0)
        ctx.restore()
      }
      ctx.restore()
    },

    plot(fn, x, y, w, h, opts = {}) {
      const {
        xMin = 0,
        xMax = 10,
        yMin = 0,
        yMax = 10,
        color = colors.accent,
        width = 3,
        progress = 1,
        alpha = 1,
      } = opts
      const p = clamp(progress)
      if (p <= 0 || typeof fn !== 'function') return
      const steps = Math.max(16, Math.round(140 * p))
      const maxX = lerp(xMin, xMax, p)
      ctx.save()
      ctx.globalAlpha *= clamp(alpha)
      ctx.strokeStyle = color
      ctx.lineWidth = width
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      let started = false
      for (let i = 0; i <= steps; i++) {
        const xv = lerp(xMin, maxX, i / steps)
        const yv = fn(xv)
        if (!Number.isFinite(yv)) {
          started = false
          continue
        }
        const px = x + ((xv - xMin) / (xMax - xMin || 1)) * w
        const py = y + h - ((yv - yMin) / (yMax - yMin || 1)) * h
        if (!started) {
          ctx.moveTo(px, py)
          started = true
        } else {
          ctx.lineTo(px, py)
        }
      }
      ctx.stroke()
      ctx.restore()
    },

    barChart(items = [], x, y, w, h, opts = {}) {
      const { progress = 1, maxVal, alpha = 1 } = opts
      if (!Array.isArray(items) || items.length === 0) return
      const vals = items.map((it) => Number(it?.value) || 0)
      const ceiling = maxVal || Math.max(1, ...vals)
      const count = items.length
      const gap = Math.min(20, Math.max(8, w * 0.04))
      const barW = Math.max(12, (w - gap * (count - 1)) / count)
      const p = easeOut(clamp(progress))

      ctx.save()
      ctx.globalAlpha *= clamp(alpha)
      items.forEach((item, i) => {
        const val = Number(item?.value) || 0
        const barH = Math.max(4, (val / ceiling) * h * p)
        const bx = x + i * (barW + gap)
        const by = y + h - barH
        const col = item?.highlight ? colors.amber : item?.color || colors.accent
        roundRectPath(ctx, bx, by, barW, barH, 8)
        ctx.fillStyle = col
        ctx.fill()
        ctx.fillStyle = colors.ink
        ctx.font = '600 15px ui-monospace, SFMono-Regular, Menlo, monospace'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'bottom'
        ctx.fillText(String(Math.round(val * p * 10) / 10), bx + barW / 2, by - 6)
        ctx.fillStyle = colors.muted
        ctx.font = '500 14px system-ui, -apple-system, sans-serif'
        ctx.textBaseline = 'top'
        ctx.fillText(String(item?.label ?? i), bx + barW / 2, y + h + 8)
      })
      ctx.restore()
    },

    nodes(list = [], edges = [], opts = {}) {
      const { progress = 1, alpha = 1 } = opts
      const p = clamp(progress)
      ctx.save()
      ctx.globalAlpha *= clamp(alpha)
      const map = new Map()
      list.forEach((n, idx) => {
        const key = n.id ?? idx
        map.set(key, n)
      })
      edges.forEach((e) => {
        const a = map.get(e.from)
        const b = map.get(e.to)
        if (!a || !b) return
        const dx = b.x - a.x
        const dy = b.y - a.y
        const dist = Math.hypot(dx, dy) || 1
        const ra = a.r || 26
        const rb = b.r || 26
        const x1 = a.x + (dx / dist) * ra
        const y1 = a.y + (dy / dist) * ra
        const x2 = b.x - (dx / dist) * rb
        const y2 = b.y - (dy / dist) * rb
        if (e.arrow === false) {
          api.line(x1, y1, x2, y2, { color: e.color || colors.muted, progress: p, width: 2 })
        } else {
          api.arrow(x1, y1, x2, y2, {
            color: e.color || colors.muted,
            progress: p,
            label: e.label || '',
          })
        }
      })
      list.forEach((n) => {
        api.circle(n.x, n.y, n.r || 26, {
          fill: n.fill || colors.surface,
          stroke: n.color || colors.accent,
          width: 2.5,
          progress: p,
          label: n.label ?? '',
          labelColor: n.labelColor || colors.ink,
          labelSize: n.labelSize || 16,
        })
      })
      ctx.restore()
    },

    callout(title, body, x, y, w, h, opts = {}) {
      const { accent = colors.accent, progress = 1, alpha = 1 } = opts
      const p = easeOut(clamp(progress))
      const slide = (1 - p) * 10
      api.card(x, y + slide, w, h, {
        fill: colors.surface,
        stroke: colors.border,
        radius: 14,
        alpha: alpha * p,
      })
      ctx.save()
      ctx.globalAlpha *= clamp(alpha) * p
      roundRectPath(ctx, x + 14, y + 16 + slide, 4, Math.max(12, h - 32), 2)
      ctx.fillStyle = accent
      ctx.fill()
      ctx.restore()
      api.text(title, x + 32, y + 30 + slide, {
        size: 18,
        weight: '600',
        color: colors.ink,
        maxWidth: w - 52,
        alpha: alpha * p,
      })
      if (body) {
        api.text(body, x + 32, y + 60 + slide, {
          size: 16,
          weight: '400',
          color: colors.muted,
          maxWidth: w - 52,
          lineHeight: 1.45,
          alpha: alpha * p,
        })
      }
    },

    codeBlock(lines = [], x, y, w, h, opts = {}) {
      const { highlightLine = -1, title = '', progress = 1, alpha = 1 } = opts
      const p = easeOut(clamp(progress))
      api.card(x, y, w, h, { fill: colors.surface, stroke: colors.border, radius: 14, alpha: alpha * p })
      let topY = y + 22
      if (title) {
        api.text(title, x + 22, y + 26, {
          size: 13,
          weight: '500',
          font: FONT_MONO,
          color: colors.muted,
          alpha: alpha * p,
        })
        api.line(x + 1, y + 42, x + w - 1, y + 42, { color: colors.border, width: 1, alpha: alpha * p })
        topY = y + 62
      }
      const rowH = Math.min(34, Math.max(24, (h - (topY - y) - 18) / Math.max(1, lines.length)))
      lines.forEach((line, idx) => {
        const lp = easeOut(sub(p, idx * 0.06, Math.min(1, idx * 0.06 + 0.45)))
        const ly = topY + idx * rowH
        if (idx === highlightLine) {
          ctx.save()
          ctx.globalAlpha *= clamp(alpha) * lp * 0.16
          roundRectPath(ctx, x + 10, ly - rowH * 0.52, w - 20, rowH - 2, 6)
          ctx.fillStyle = colors.accent
          ctx.fill()
          ctx.restore()
        }
        api.text(String(idx + 1).padStart(2, '0'), x + 22, ly, {
          size: 14,
          font: FONT_MONO,
          color: idx === highlightLine ? colors.accent : colors.muted,
          baseline: 'middle',
          alpha: alpha * lp * 0.85,
        })
        api.text(String(line ?? ''), x + 56, ly, {
          size: 15,
          weight: idx === highlightLine ? '600' : '400',
          font: FONT_MONO,
          color: idx === highlightLine ? colors.ink : colors.muted,
          baseline: 'middle',
          alpha: alpha * lp,
        })
      })
    },

    timelineTrack(steps = [], x, y, w, opts = {}) {
      const { activeIndex = 0, progress = 1, alpha = 1 } = opts
      if (!Array.isArray(steps) || steps.length === 0) return
      const p = easeOut(clamp(progress))
      const count = steps.length
      const spanW = Math.max(120, w)
      const stepDist = count > 1 ? spanW / (count - 1) : 0
      const startX = count > 1 ? x : x + spanW / 2

      if (count > 1) {
        api.line(startX, y, startX + spanW, y, { color: colors.border, width: 3, alpha: alpha * p })
        const activeFrac = clamp(activeIndex / (count - 1))
        api.line(startX, y, startX + spanW * activeFrac * p, y, {
          color: colors.accent,
          width: 3.5,
          alpha: alpha * p,
        })
      }

      steps.forEach((step, idx) => {
        const sx = count > 1 ? startX + idx * stepDist : startX
        const spStep = easeOut(sub(p, idx * 0.08, Math.min(1, idx * 0.08 + 0.5)))
        const active = idx === activeIndex
        const done = idx < activeIndex
        const label = typeof step === 'string' ? step : step?.title || step?.label || `Step ${idx + 1}`
        const r = active ? 22 : 16
        api.circle(sx, y, r, {
          fill: active ? colors.accent : done ? colors.green : colors.surface,
          stroke: active ? colors.ink : done ? colors.green : colors.border,
          width: active ? 2.5 : 1.75,
          alpha: alpha * spStep,
          label: String(idx + 1),
          labelColor: active || done ? '#08101c' : colors.ink,
          labelSize: active ? 16 : 14,
        })
        api.text(label, sx, y + 40, {
          size: active ? 16 : 14,
          weight: active ? '600' : '400',
          color: active ? colors.ink : colors.muted,
          align: 'center',
          maxWidth: Math.max(110, stepDist - 16),
          alpha: alpha * spStep,
        })
      })
    },

    arrayRow(items = [], x, y, opts = {}) {
      const {
        activeIndex = -1,
        lowIndex = -1,
        highIndex = -1,
        foundIndex = -1,
        cellW = 86,
        cellH = 74,
        gap = 12,
        progress = 1,
        alpha = 1,
      } = opts
      if (!Array.isArray(items) || items.length === 0) return
      const p = easeOut(clamp(progress))
      items.forEach((val, idx) => {
        const cxCell = x + idx * (cellW + gap)
        const cp = easeOut(sub(p, idx * 0.04, Math.min(1, idx * 0.04 + 0.55)))
        const inRange =
          lowIndex === -1 && highIndex === -1 ? true : idx >= lowIndex && idx <= highIndex
        const isFound = idx === foundIndex
        const isActive = idx === activeIndex
        const fill = isFound
          ? colors.green
          : isActive
            ? colors.accent
            : inRange
              ? colors.surface
              : colors.bg
        const stroke = isFound
          ? '#ffffff'
          : isActive
            ? '#ffffff'
            : inRange
              ? colors.border
              : colors.grid
        const labelColor = isFound || isActive ? '#08101c' : inRange ? colors.ink : colors.muted
        api.rect(cxCell, y + (1 - cp) * 14, cellW, cellH, {
          fill,
          stroke,
          width: isFound || isActive ? 2.5 : 1.5,
          radius: 10,
          label: String(val),
          labelColor,
          labelSize: 22,
          alpha: alpha * cp * (inRange ? 1 : 0.45),
        })
        api.text(String(idx), cxCell + cellW / 2, y + cellH + 18, {
          size: 12,
          font: FONT_MONO,
          color: colors.muted,
          align: 'center',
          alpha: alpha * cp * 0.85,
        })
        const tags = []
        if (idx === lowIndex) tags.push('lo')
        if (idx === activeIndex) tags.push('mid')
        if (idx === highIndex) tags.push('hi')
        if (tags.length > 0) {
          api.kicker(tags.join('·'), cxCell + cellW / 2, y - 20, {
            color: isFound ? colors.green : colors.accent,
            alpha: alpha * cp,
          })
        }
      })
    },

    wave(fn, x, y, w, h, opts = {}) {
      const {
        amplitude = h * 0.35,
        freq = 2,
        phase = 0,
        color = colors.accent,
        width = 3,
        progress = 1,
        baseline = true,
        alpha = 1,
      } = opts
      const p = clamp(progress)
      if (p <= 0) return
      const midY = y + h / 2
      if (baseline) {
        api.line(x, midY, x + w, midY, { color: colors.border, width: 1, dashed: true, alpha: alpha * 0.7 })
      }
      const waveFn = typeof fn === 'function' ? fn : (u) => Math.sin(u * Math.PI * 2 * freq + phase)
      const steps = Math.max(24, Math.round(160 * p))
      ctx.save()
      ctx.globalAlpha *= clamp(alpha)
      ctx.strokeStyle = color
      ctx.lineWidth = width
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      for (let i = 0; i <= steps; i++) {
        const u = (i / steps) * p
        const px = x + u * w
        const py = midY - waveFn(u) * amplitude
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.stroke()
      ctx.restore()
    },

    captionBar(text, opts = {}) {
      if (!text) return
      const { alpha = 1 } = opts
      const a = clamp(alpha)
      api.card(140, VIDEO_HEIGHT - 82, VIDEO_WIDTH - 280, 56, {
        fill: colors.surface,
        stroke: colors.border,
        radius: 10,
        alpha: a * 0.92,
      })
      api.text(String(text), VIDEO_WIDTH / 2, VIDEO_HEIGHT - 54, {
        size: 17,
        weight: '500',
        font: FONT_SANS,
        color: colors.ink,
        align: 'center',
        baseline: 'middle',
        maxWidth: VIDEO_WIDTH - 320,
        alpha: a,
      })
    },

    image(url, x, y, w, h, opts = {}) {
      const {
        fit = 'cover',
        radius = 14,
        progress = 1,
        alpha = 1,
        zoom = 1,
        panX = 0,
        panY = 0,
        stroke = colors.border,
        bg = colors.surface,
        badge = '',
        caption = '',
        fallbackUrl = '',
        placeholder = '',
      } = opts

      const p = easeOut(clamp(progress))
      if (p <= 0 || w <= 0 || h <= 0) return
      usedImageCount++
      const a = clamp(alpha) * p

      // Match optional fallbackUrl from grounded artifact.images metadata if omitted by code
      let matchedFallback = fallbackUrl
      if (!matchedFallback && Array.isArray(images)) {
        const hit = images.find((im) => im?.url === url && im?.fallbackUrl)
        if (hit) matchedFallback = hit.fallbackUrl
      }
      const entry = loadCachedImageEntry(url, matchedFallback)

      ctx.save()
      ctx.globalAlpha *= a
      roundRectPath(ctx, x, y, w, h, radius)
      ctx.fillStyle = bg
      ctx.fill()
      ctx.clip()

      if (entry.status === 'loaded' && entry.el) {
        const iw = entry.el.naturalWidth || w
        const ih = entry.el.naturalHeight || h
        const scale =
          fit === 'contain'
            ? Math.min(w / iw, h / ih) * zoom
            : Math.max(w / iw, h / ih) * zoom
        const dw = iw * scale
        const dh = ih * scale
        const dx = x + (w - dw) / 2 + panX
        const dy = y + (h - dh) / 2 + panY
        try {
          ctx.drawImage(entry.el, dx, dy, dw, dh)
        } catch {
          /* ignore transient decode errors */
        }
      } else {
        const grad = ctx.createLinearGradient(x, y, x + w, y + h)
        grad.addColorStop(0, colors.surface)
        grad.addColorStop(1, colors.bg)
        ctx.fillStyle = grad
        ctx.fillRect(x, y, w, h)
        const label = String(placeholder || caption || badge || 'Visual').slice(0, 32)
        ctx.fillStyle = colors.muted
        ctx.font = `500 15px ${FONT_SANS}`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(label, x + w / 2, y + h / 2)
      }

      if (caption) {
        const barH = Math.min(54, Math.max(34, h * 0.22))
        const capGrad = ctx.createLinearGradient(0, y + h - barH - 16, 0, y + h)
        capGrad.addColorStop(0, 'rgba(8, 11, 18, 0)')
        capGrad.addColorStop(1, 'rgba(8, 11, 18, 0.84)')
        ctx.fillStyle = capGrad
        ctx.fillRect(x, y + h - barH - 16, w, barH + 16)
        ctx.fillStyle = '#f8fafc'
        ctx.font = `500 14px ${FONT_SANS}`
        ctx.textAlign = 'left'
        ctx.textBaseline = 'bottom'
        ctx.fillText(String(caption).slice(0, 64), x + 16, y + h - 12, w - 32)
      }
      ctx.restore()

      if (stroke) {
        ctx.save()
        ctx.globalAlpha *= a
        roundRectPath(ctx, x, y, w, h, radius)
        ctx.strokeStyle = stroke
        ctx.lineWidth = 1.5
        ctx.stroke()
        ctx.restore()
      }

      if (badge) {
        api.badge(badge, x + 16 + Math.min(180, badge.length * 4.5), y + 22, colors.accent)
      }
    },

    logo(url, x, y, size = 120, opts = {}) {
      const {
        radius = 20,
        pad = 16,
        bg = 'rgba(255, 255, 255, 0.96)',
        stroke = colors.border,
        progress = 1,
        alpha = 1,
        springPop = true,
      } = opts
      const s = springPop ? lerp(0.84, 1, spring(progress)) : 1
      const w = size * s
      const ox = x + (size - w) / 2
      const oy = y + (size - w) / 2
      api.card(ox, oy, w, w, { fill: bg, stroke, radius, alpha: clamp(alpha) * easeOut(clamp(progress)) })
      api.image(url, ox + pad, oy + pad, Math.max(20, w - pad * 2), Math.max(20, w - pad * 2), {
        fit: 'contain',
        radius: Math.max(6, radius - 6),
        bg: 'transparent',
        stroke: '',
        progress,
        alpha,
        placeholder: subject || 'Logo',
      })
    },

    avatar(url, x, y, r = 64, opts = {}) {
      const {
        name = '',
        role = '',
        ringColor = colors.accent,
        progress = 1,
        alpha = 1,
      } = opts
      const p = easeOut(clamp(progress))
      if (p <= 0) return
      usedImageCount++
      const a = clamp(alpha) * p

      let matchedFallback = ''
      if (Array.isArray(images)) {
        const hit = images.find((im) => im?.url === url && im?.fallbackUrl)
        if (hit) matchedFallback = hit.fallbackUrl
      }
      const entry = loadCachedImageEntry(url, matchedFallback)

      ctx.save()
      ctx.globalAlpha *= a
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fillStyle = colors.surface
      ctx.fill()
      ctx.save()
      ctx.clip()

      if (entry.status === 'loaded' && entry.el) {
        const iw = entry.el.naturalWidth || r * 2
        const ih = entry.el.naturalHeight || r * 2
        const scale = Math.max((r * 2) / iw, (r * 2) / ih)
        const dw = iw * scale
        const dh = ih * scale
        try {
          ctx.drawImage(entry.el, x - dw / 2, y - dh / 2, dw, dh)
        } catch {
          /* ignore */
        }
      } else {
        ctx.fillStyle = colors.accent
        ctx.font = `600 ${Math.round(r * 0.55)}px ${FONT_SANS}`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        const initials = String(name || subject || '?')
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() || '')
          .join('')
        ctx.fillText(initials || '?', x, y)
      }
      ctx.restore()

      ctx.beginPath()
      ctx.arc(x, y, r + 1.5, 0, Math.PI * 2)
      ctx.strokeStyle = ringColor
      ctx.lineWidth = 3
      ctx.stroke()
      ctx.restore()

      if (name) {
        api.text(name, x, y + r + 24, {
          size: 19,
          weight: '600',
          color: colors.ink,
          align: 'center',
          alpha: a,
        })
      }
      if (role) {
        api.text(role, x, y + r + 48, {
          size: 14,
          weight: '400',
          color: colors.muted,
          align: 'center',
          alpha: a,
        })
      }
    },

    collage(items = [], x, y, w, h, opts = {}) {
      const list = (Array.isArray(items) ? items : []).slice(0, 4)
      if (!list.length) return
      const { cols = Math.min(2, list.length), gap = 14, radius = 14, progress = 1, alpha = 1 } = opts
      const rows = Math.ceil(list.length / Math.max(1, cols))
      const cellW = (w - gap * (cols - 1)) / cols
      const cellH = (h - gap * (rows - 1)) / rows
      list.forEach((it, idx) => {
        const u = typeof it === 'string' ? it : it?.url
        if (!u) return
        const col = idx % cols
        const row = Math.floor(idx / cols)
        const itemP = easeOut(sub(progress, idx * 0.1, Math.min(1, idx * 0.1 + 0.55)))
        const cxCell = x + col * (cellW + gap)
        const cyCell = y + row * (cellH + gap) + (1 - itemP) * 16
        api.image(u, cxCell, cyCell, cellW, cellH, {
          radius,
          fit: 'cover',
          zoom: 1 + 0.04 * timing.sp,
          progress: itemP,
          alpha,
          caption: typeof it === 'object' ? it?.caption || it?.title || '' : '',
          fallbackUrl: typeof it === 'object' ? it?.fallbackUrl || '' : '',
        })
      })
    },

    // HyperFrames-style word-by-word blur-resolve reveal (text settles dead still after land)
    blurInText(str, x, y, opts = {}) {
      const {
        progress = 1,
        stagger = 0.08,
        size = 38,
        weight = '600',
        color = colors.ink,
        align = 'left',
        font = FONT_SANS,
        alpha = 1,
      } = opts
      const words = String(str ?? '').trim().split(/\s+/).filter(Boolean)
      if (!words.length) return
      ctx.save()
      ctx.font = `${weight} ${size}px ${font}`
      const spaceW = ctx.measureText(' ').width
      const widths = words.map((w) => ctx.measureText(w).width)
      const totalW = widths.reduce((a, b) => a + b, 0) + spaceW * Math.max(0, words.length - 1)
      let cursorX = align === 'center' ? x - totalW / 2 : align === 'right' ? x - totalW : x
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = color
      const span = Math.max(0.2, 1 - stagger * Math.max(0, words.length - 1))
      words.forEach((word, idx) => {
        const start = Math.min(0.85, idx * stagger)
        const wp = expoOut(sub(progress, start, Math.min(1, start + span)))
        ctx.globalAlpha = clamp(alpha) * wp
        ctx.fillText(word, cursorX, y)
        cursorX += widths[idx] + spaceW
      })
      ctx.restore()
    },

    // 3-frame dip cut seam pulse inspired by HyperFrames transitions
    dipCut(strength = 0.38) {
      const edge = timing.st < 0.12 ? 1 - timing.st / 0.12 : timing.scene.duration - timing.st < 0.12 ? 1 - (timing.scene.duration - timing.st) / 0.12 : 0
      if (edge <= 0) return
      ctx.save()
      ctx.globalAlpha = clamp(edge * strength)
      ctx.fillStyle = '#000000'
      ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT)
      ctx.restore()
    },

    // Declarative HyperFrames Shot Composer (zero pixel math mistakes; always uses grounded images)
    composeScene(sceneOverride = {}) {
      const sc = { ...(timing.scene || {}), ...(sceneOverride || {}) }
      const pEnter = expoOut(sub(timing.sp, 0, 0.32))
      const idx = timing.sceneIndex
      const allImgs = Array.isArray(images) ? images : []
      const heroImg =
        sc.imageUrl
          ? { url: sc.imageUrl, fallbackUrl: sc.imageFallbackUrl, kind: sc.imageKind || 'photo', title: sc.imageCaption || sc.title }
          : allImgs[idx % Math.max(1, allImgs.length)] || null

      api.clear()
      api.grid(64, 0.05)
      api.title(sc.title || subject || 'Overview', '', pEnter, {
        kickerText: `Scene ${idx + 1}`,
        serif: true,
      })

      if (heroImg && heroImg.url) {
        const cardP = power4Out(sub(timing.sp, 0.05, 0.42))
        if (heroImg.kind === 'logo') {
          api.logo(heroImg.url, 110, 195, 220, { progress: cardP, fallbackUrl: heroImg.fallbackUrl || '' })
          api.callout(sc.title || '', sc.caption || '', 380, 200, 780, 240, {
            accent: colors.accent,
            progress: sub(timing.sp, 0.12, 0.52),
          })
        } else if (heroImg.kind === 'portrait') {
          api.avatar(heroImg.url, 250, 315, 118, {
            name: heroImg.title || sc.title,
            role: sc.imageCaption || '',
            progress: cardP,
          })
          api.callout(sc.title || '', sc.caption || '', 430, 200, 740, 240, {
            accent: colors.accent2,
            progress: sub(timing.sp, 0.12, 0.52),
          })
        } else if (idx >= 2 && allImgs.length >= 3) {
          const strip = allImgs.slice(0, 4)
          api.collage(strip, 84, 175, 560, 380, { progress: cardP })
          api.callout(sc.title || '', sc.caption || '', 675, 195, 520, 340, {
            accent: colors.accent,
            progress: sub(timing.sp, 0.12, 0.52),
          })
        } else {
          api.image(heroImg.url, 84, 175, 540, 360, {
            zoom: 1 + 0.05 * timing.sp,
            progress: cardP,
            caption: heroImg.title || sc.imageCaption || '',
            fallbackUrl: heroImg.fallbackUrl || '',
          })
          api.callout(sc.title || '', sc.caption || '', 655, 195, 540, 320, {
            accent: colors.accent,
            progress: sub(timing.sp, 0.12, 0.52),
          })
        }
      } else {
        api.card(120, 175, 1040, 380, { alpha: 0.94, radius: 18 })
        api.callout(sc.title || 'Overview', sc.caption || '', 170, 230, 940, 240, {
          accent: colors.accent,
          progress: sub(timing.sp, 0.1, 0.5),
        })
      }

      if (sc.caption) api.captionBar(sc.caption, { alpha: sub(timing.sp, 0.08, 0.35) })
      api.dipCut(0.28)
    },

    drawText(str, x, y, opts) {
      return api.text(str, x, y, opts)
    },
    drawImage(url, x, y, w, h, opts) {
      return api.image(url, x, y, w, h, opts)
    },
    roundedRect(x, y, w, h, opts) {
      return api.rect(x, y, w, h, opts)
    },
    fillRect(x, y, w, h, opts) {
      return api.rect(x, y, w, h, opts)
    },
  }

  return api
}

const UNSAFE_CODE_PATTERNS = [
  /(?<![.\w$])(?:window|document|globalThis|self|localStorage|sessionStorage|indexedDB|navigator|location|history|top|parent|frames|opener)\s*[.[]/,
  /(?<![.\w$])(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts)\s*\(/,
  /(?<![.\w$])(?:eval|Function)\s*\(/,
  /(?<![.\w$])import\s*\(/,
  /\.__proto__\b|(?<![.\w$])constructor\s*\(/,
]

const SHADOWED_GLOBALS = [
  'window',
  'document',
  'globalThis',
  'self',
  'fetch',
  'localStorage',
  'sessionStorage',
  'navigator',
  'location',
  'XMLHttpRequest',
  'WebSocket',
]

// Blanks comments and string/template literal text while keeping executable code,
// including expressions inside template literals, so safety checks do not false-positive
// on captions like "the document." and cannot be bypassed via template interpolation.
function stripNonCodeForScan(source) {
  const s = String(source || '')
  let out = ''
  let i = 0
  let state = 'code'
  const stateStack = []
  const templateExprDepths = []
  let braceDepth = 0
  while (i < s.length) {
    const ch = s[i]
    const next = s[i + 1]
    if (state === 'code') {
      if (ch === '/' && next === '/') {
        state = 'lineComment'
        out += '  '
        i += 2
        continue
      }
      if (ch === '/' && next === '*') {
        state = 'blockComment'
        out += '  '
        i += 2
        continue
      }
      if (ch === '"' || ch === "'") {
        state = 'string'
        out += ' '
        i++
        continue
      }
      if (ch === '`') {
        stateStack.push(state)
        state = 'template'
        out += ' '
        i++
        continue
      }
      if (templateExprDepths.length > 0) {
        if (ch === '{') {
          braceDepth++
        } else if (ch === '}') {
          if (braceDepth === 0) {
            templateExprDepths.pop()
            state = 'template'
            out += ' '
            i++
            continue
          }
          braceDepth--
        }
      }
      out += ch
      i++
      continue
    }
    if (state === 'lineComment') {
      if (ch === '\n') {
        state = 'code'
        out += '\n'
      } else {
        out += ' '
      }
      i++
      continue
    }
    if (state === 'blockComment') {
      if (ch === '*' && next === '/') {
        out += '  '
        i += 2
        state = 'code'
      } else {
        out += ch === '\n' ? '\n' : ' '
        i++
      }
      continue
    }
    if (state === 'string') {
      if (ch === '\\') {
        out += '  '
        i += 2
        continue
      }
      if (ch === '"' || ch === "'") state = 'code'
      out += ch === '\n' ? '\n' : ' '
      i++
      continue
    }
    if (state === 'template') {
      if (ch === '\\') {
        out += '  '
        i += 2
        continue
      }
      if (ch === '`') {
        state = stateStack.pop() || 'code'
        out += ' '
        i++
        continue
      }
      if (ch === '$' && next === '{') {
        templateExprDepths.push(true)
        braceDepth = 0
        state = 'code'
        out += '  '
        i += 2
        continue
      }
      out += ch === '\n' ? '\n' : ' '
      i++
      continue
    }
  }
  return out
}

export function compileVideoRenderer(code) {
  const source = String(code || '')
    .trim()
    .replace(/^\s*export\s+default\s+/gm, '')
    .replace(/^\s*export\s+/gm, '')
  if (!source) {
    return { fn: null, error: 'No render code provided.' }
  }

  const scanSource = stripNonCodeForScan(source)
  for (const re of UNSAFE_CODE_PATTERNS) {
    if (re.test(scanSource)) {
      return {
        fn: null,
        error: 'Blocked unsafe browser API access in video code. Only ctx, api, and Math are allowed.',
      }
    }
  }

  // Avoid passing a shadowed global as a parameter when the snippet declares a top-level
  // binding with the same name (e.g. `const location = "..."`), which would throw a
  // "Identifier has already been declared" SyntaxError in strict mode.
  const declared = new Set()
  const declRe = /\b(?:const|let|class|function)\s+([A-Za-z_$][\w$]*)/g
  let declMatch
  while ((declMatch = declRe.exec(scanSource))) declared.add(declMatch[1])
  const shadowParams = SHADOWED_GLOBALS.filter((name) => !declared.has(name))

  const wrappedBody = `
    "use strict";
    ${source}
    if (typeof render === "function") {
      return render(ctx, api);
    }
    if (typeof draw === "function") {
      return draw(ctx, api);
    }
    if (typeof renderFrame === "function") {
      return renderFrame(ctx, api);
    }
    if (typeof drawFrame === "function") {
      return drawFrame(ctx, api);
    }
    if (typeof renderScene === "function") {
      return renderScene(ctx, api);
    }
    if (typeof drawScene === "function") {
      return drawScene(ctx, api);
    }
  `

  try {
    const compiled = new Function(
      'ctx',
      'api',
      'Math',
      ...shadowParams,
      wrappedBody
    )
    return {
      fn: (ctx, api) => compiled(ctx, api, Math),
      error: null,
    }
  } catch (err) {
    return {
      fn: null,
      error: err?.message || 'Syntax error in video code.',
    }
  }
}

function resolveSceneAutoVisual(timing, images = []) {
  const sc = timing?.scene || {}
  const list = Array.isArray(images) ? images : []
  if (sc.imageUrl) {
    return {
      url: sc.imageUrl,
      fallbackUrl: sc.imageFallbackUrl || '',
      kind: sc.imageKind || 'photo',
      title: sc.imageCaption || sc.title || '',
    }
  }
  if (!list.length) return null
  return list[timing.sceneIndex % list.length] || list[0]
}

function drawAutoVisualShowcase(api, visual, timing, images) {
  if (!visual?.url) return
  const p = expoOut(sub(timing.sp, 0.06, 0.42))
  if (p <= 0.02) return

  if (visual.kind === 'logo') {
    api.logo(visual.url, 1084, 34, 118, {
      radius: 18,
      pad: 14,
      progress: p,
      alpha: 0.96,
    })
  } else if (visual.kind === 'portrait') {
    api.card(956, 26, 264, 146, { radius: 16, alpha: 0.88 * p })
    api.avatar(visual.url, 1020, 98, 44, {
      ringColor: api.colors.accent,
      progress: p,
    })
    api.text(visual.title || api.subject || 'Featured', 1078, 86, {
      size: 14,
      weight: '600',
      maxWidth: 132,
      alpha: p,
    })
  } else if (timing.sceneIndex >= 2 && Array.isArray(images) && images.length >= 3) {
    const pair = images.filter((im) => im?.url && im.kind !== 'logo').slice(0, 2)
    if (pair.length >= 2) {
      api.collage(pair, 916, 28, 304, 138, { cols: 2, gap: 8, radius: 10, progress: p })
      return
    }
    api.image(visual.url, 948, 28, 272, 152, {
      radius: 12,
      zoom: 1 + 0.05 * timing.sp,
      progress: p,
      caption: visual.title || '',
      fallbackUrl: visual.fallbackUrl || '',
    })
  } else {
    api.image(visual.url, 948, 28, 272, 152, {
      radius: 12,
      zoom: 1 + 0.05 * timing.sp,
      progress: p,
      caption: visual.title || '',
      fallbackUrl: visual.fallbackUrl || '',
    })
  }
}

export function renderVideoFrame({ ctx, compiledFn, timing, themeKey, subject, images = [], fps = 30, onSfx }) {
  const api = createVideoApi({ ctx, timing, themeKey, subject, images, fps, onSfx })
  ctx.save()
  try {
    compiledFn(ctx, api)
    if (api._getUsedImages() === 0) {
      const autoVisual = resolveSceneAutoVisual(timing, images)
      if (autoVisual) drawAutoVisualShowcase(api, autoVisual, timing, images)
    }
    return null
  } catch (err) {
    return err?.message || 'Runtime error while rendering frame.'
  } finally {
    ctx.restore()
  }
}

export function buildFallbackVideoCode(title, scenes = []) {
  const safeTitle = JSON.stringify(title || 'Concept Explainer')
  const sceneLines = (Array.isArray(scenes) ? scenes : []).map((s, idx) => {
    const t = JSON.stringify(s?.title || `Scene ${idx + 1}`)
    const c = JSON.stringify(s?.caption || '')
    return `  { title: ${t}, caption: ${c} }`
  })
  return `const SCENES = [\n${sceneLines.join(',\n')}\n];
api.clear();
api.grid(64, 0.06);
const idx = api.sceneIndex;
const cur = SCENES[idx] || { title: api.scene.title, caption: api.scene.caption };
const enter = api.easeOut(api.sub(api.sp, 0, 0.35));
if (api.sp > 0.08 && api.sp < 0.16) api.sfx("pop", "enter-" + idx);
api.title(idx === 0 ? ${safeTitle} : cur.title, idx === 0 ? cur.title : "", enter, {
  kickerText: "Scene " + (idx + 1) + " of " + SCENES.length,
  serif: true,
});
api.camera({ zoom: 1 + 0.018 * api.sp }, () => {
  api.card(140, 175, 1000, 390, { alpha: 0.96, radius: 18 });
  api.timelineTrack(SCENES, 220, 265, 840, { activeIndex: idx, progress: api.sub(api.sp, 0.04, 0.52) });
  api.callout(cur.title || "Key step", cur.caption || "", 200, 365, 880, 155, {
    accent: idx === SCENES.length - 1 ? api.colors.green : api.colors.accent,
    progress: api.sub(api.sp, 0.14, 0.65),
  });
});`
}

export function videoToMarkdown(artifact) {
  const scenes = artifact?.scenes || []
  const total = scenes.reduce((acc, s) => acc + (Number(s.duration) || 5), 0)
  const lines = [
    `# ${artifact?.title || 'Programmatic Explainer Video'}`,
    '',
    artifact?.subject ? `Subject: ${artifact.subject} · Duration: ${total}s` : `Duration: ${total}s`,
    '',
    '## Scenes',
    '',
  ]
  scenes.forEach((s, idx) => {
    lines.push(`### ${idx + 1}. ${s.title} (${s.duration}s)`)
    if (s.caption) lines.push(s.caption)
    lines.push('')
  })
  lines.push('## Render Code', '', '```js', artifact?.code || '', '```', '')
  return lines.join('\n')
}
