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

export function createVideoApi({ ctx, timing, themeKey = 'midnight', subject = '' }) {
  const colors = VIDEO_THEMES[themeKey] || VIDEO_THEMES.midnight

  const api = {
    t: timing.t,
    duration: timing.duration,
    progress: timing.progress,
    sceneIndex: timing.sceneIndex,
    sceneId: timing.sceneId,
    scene: timing.scene,
    st: timing.st,
    sp: timing.sp,
    subject,
    W: VIDEO_WIDTH,
    H: VIDEO_HEIGHT,
    cx: VIDEO_WIDTH / 2,
    cy: VIDEO_HEIGHT / 2,
    colors,
    clamp,
    lerp,
    ease,
    easeOut,
    easeIn,
    spring,
    sub,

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
        font = 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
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

    title(heading, subtitle = '', alpha = 1) {
      const a = clamp(alpha)
      const slideY = (1 - easeOut(a)) * 14
      api.text(heading, VIDEO_WIDTH / 2, 74 + slideY, {
        size: 38,
        weight: '700',
        color: colors.ink,
        align: 'center',
        baseline: 'middle',
        alpha: a,
      })
      if (subtitle) {
        api.text(subtitle, VIDEO_WIDTH / 2, 114 + slideY, {
          size: 20,
          weight: '400',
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

export function renderVideoFrame({ ctx, compiledFn, timing, themeKey, subject }) {
  const api = createVideoApi({ ctx, timing, themeKey, subject })
  ctx.save()
  try {
    compiledFn(ctx, api)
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
api.title(idx === 0 ? ${safeTitle} : cur.title, idx === 0 ? cur.title : "", api.easeOut(api.sp));
api.badge("SCENE " + (idx + 1) + " / " + SCENES.length, 640, 86, api.colors.accent);
api.card(210, 220, 860, 300, { alpha: api.sub(api.sp, 0.05, 0.3), radius: 18 });
const count = Math.max(1, SCENES.length);
const step = Math.min(140, 860 / count);
for (let i = 0; i < count; i++) {
  const nx = 640 + (i - (count - 1) / 2) * step;
  const ny = 300;
  const active = i === idx;
  const revealed = api.sub(api.sp, i / (count + 2), Math.min(1, (i + 1.2) / (count + 2)));
  api.circle(nx, ny, active ? 24 : 17, {
    fill: active ? api.colors.accent : i < idx ? api.colors.green : api.colors.surface,
    stroke: active ? api.colors.ink : api.colors.accent,
    width: active ? 3 : 2,
    alpha: 0.25 + 0.75 * revealed,
    label: String(i + 1),
  });
}
api.text(cur.title || "", 640, 400, {
  size: 30,
  weight: "700",
  color: api.colors.ink,
  align: "center",
  maxWidth: 760,
  alpha: api.sub(api.sp, 0.12, 0.45),
});
api.text(cur.caption || "", 640, 460, {
  size: 20,
  color: api.colors.muted,
  align: "center",
  maxWidth: 780,
  alpha: api.sub(api.sp, 0.25, 0.6),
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
