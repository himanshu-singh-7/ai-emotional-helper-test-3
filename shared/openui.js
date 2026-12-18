/**
 * Safe OpenUI Lang parser and balanced generative-UI specification (inspired by thesysdev/openui).
 * Designed for balanced chat output: human prose first, interactive OpenUI cards only when helpful.
 */

export const ALLOWED_OPENUI_COMPONENTS = new Set([
  'Stack',
  'Grid',
  'Card',
  'CardHeader',
  'TextContent',
  'Badge',
  'Callout',
  'MetricsRow',
  'Metric',
  'Table',
  'Steps',
  'CheckList',
  'Buttons',
  'Button',
  'Divider',
])

export const OPENUI_BALANCED_PROMPT = `OPENUI BALANCED MODE (Text + Interactive UI):
- Default to warm, natural human text. Never replace empathy, casual chat, or venting with cold UI cards.
- When structure genuinely helps the student think or act (study plans, side-by-side comparisons, concept takeaways, metrics/formulas, or interactive checklists), write 2–3 human sentences FIRST, then optionally add ONE concise <openui>...</openui> block right beneath.
- Use compact OpenUI Lang assignment syntax (one statement per line, \`root = ...\` last or first):
  root = Card([header, checklist])
  header = CardHeader("Title", "Short 1-line subtitle")
  checklist = CheckList(["Step 1", "Step 2", "Step 3"])
  Components available:
  • Card([children])
  • CardHeader(title, subtitle?)
  • Stack([children], "vertical"|"horizontal"?)
  • Grid([children], cols?)
  • TextContent(text, "body"|"muted"|"lead"?)
  • Badge(label, "accent"|"warm"|"neutral"?)
  • Callout(title, body, "info"|"warm"|"success"?)
  • MetricsRow([Metric(value, label, note?), ...])
  • Steps([{label, detail?}, ...]) or Steps(["Step 1", "Step 2"])
  • CheckList(["Item 1", "Item 2"])
  • Table(["Col A", "Col B"], [["row1a", "row1b"], ["row2a", "row2b"]])
  • Buttons([Button(label, @ToAssistant("prompt") | @OpenCanvas("video"|"slides"|"quiz", "topic") | @OpenBreathing(), "primary"|"secondary"?)])
- Never emit <openui> during crisis/emotional safety replies or alongside <canvas>.`

export function extractOpenUiBlock(replyText) {
  const source = String(replyText || '')
  const openMatch = source.match(/<openui\b[^>]*>/i)
  if (!openMatch) {
    return { reply: source.trim(), openuiRaw: '', openuiAst: null }
  }
  const start = openMatch.index
  const bodyStart = start + openMatch[0].length
  const afterOpen = source.slice(bodyStart)
  const closeMatch = afterOpen.match(/<\/openui>/i)
  const bodyEnd = closeMatch ? bodyStart + closeMatch.index : source.length
  const removeEnd = closeMatch ? bodyEnd + closeMatch[0].length : source.length

  const openuiRaw = source.slice(bodyStart, bodyEnd).trim()
  const cleanText = (source.slice(0, start) + source.slice(removeEnd)).replace(/\n{3,}/g, '\n\n').trim()
  const openuiAst = openuiRaw ? parseOpenUiProgram(openuiRaw) : null
  return {
    reply: cleanText,
    openuiRaw,
    openuiAst: openuiAst && openuiAst.root ? openuiAst : null,
  }
}

function skipWs(src, pos) {
  while (pos < src.length && /\s/.test(src[pos])) pos++
  return pos
}

function parseValue(src, pos) {
  pos = skipWs(src, pos)
  if (pos >= src.length) return [null, pos]
  const ch = src[pos]

  // String
  if (ch === '"' || ch === "'") {
    const quote = ch
    pos++
    let out = ''
    while (pos < src.length) {
      const c = src[pos]
      if (c === '\\' && pos + 1 < src.length) {
        const next = src[pos + 1]
        if (next === 'n') out += '\n'
        else if (next === 't') out += '\t'
        else out += next
        pos += 2
        continue
      }
      if (c === quote) {
        pos++
        break
      }
      out += c
      pos++
    }
    return [out, pos]
  }

  // Array
  if (ch === '[') {
    pos++
    const arr = []
    while (pos < src.length) {
      pos = skipWs(src, pos)
      if (pos >= src.length) break
      if (src[pos] === ']') {
        pos++
        break
      }
      const [val, nextPos] = parseValue(src, pos)
      arr.push(val)
      pos = skipWs(src, nextPos)
      if (src[pos] === ',') pos++
      else if (src[pos] === ']') {
        pos++
        break
      } else if (nextPos === pos) {
        pos++
      }
    }
    return [arr, pos]
  }

  // Object
  if (ch === '{') {
    pos++
    const obj = {}
    while (pos < src.length) {
      pos = skipWs(src, pos)
      if (pos >= src.length) break
      if (src[pos] === '}') {
        pos++
        break
      }
      let key = ''
      if (src[pos] === '"' || src[pos] === "'") {
        const [k, kp] = parseValue(src, pos)
        key = String(k || '')
        pos = kp
      } else {
        const m = src.slice(pos).match(/^([a-zA-Z_][a-zA-Z0-9_-]*)/)
        if (!m) break
        key = m[1]
        pos += m[1].length
      }
      pos = skipWs(src, pos)
      if (src[pos] === ':') pos++
      const [val, vp] = parseValue(src, pos)
      if (key) obj[key] = val
      pos = skipWs(src, vp)
      if (src[pos] === ',') pos++
      else if (src[pos] === '}') {
        pos++
        break
      } else if (vp === pos) {
        pos++
      }
    }
    return [obj, pos]
  }

  // Action directive: @ToAssistant("...") | @OpenCanvas("video", "topic") | @OpenBreathing()
  if (ch === '@') {
    const m = src.slice(pos).match(/^@([A-Za-z_][A-Za-z0-9_]*)\s*\(/)
    if (m) {
      const actionName = m[1]
      pos += m[0].length
      const args = []
      while (pos < src.length) {
        pos = skipWs(src, pos)
        if (pos >= src.length) break
        if (src[pos] === ')') {
          pos++
          break
        }
        const [val, np] = parseValue(src, pos)
        args.push(val)
        pos = skipWs(src, np)
        if (src[pos] === ',') pos++
        else if (src[pos] === ')') {
          pos++
          break
        } else if (np === pos) pos++
      }
      return [{ __openuiAction: actionName, args }, pos]
    }
  }

  // Number
  const numMatch = src.slice(pos).match(/^-?\d+(?:\.\d+)?(?![a-zA-Z_])/)
  if (numMatch) {
    return [Number(numMatch[0]), pos + numMatch[0].length]
  }

  // Keywords & component calls / refs
  const identMatch = src.slice(pos).match(/^([A-Za-z_][A-Za-z0-9_]*)/)
  if (identMatch) {
    const ident = identMatch[1]
    pos += ident.length
    if (ident === 'true') return [true, pos]
    if (ident === 'false') return [false, pos]
    if (ident === 'null') return [null, pos]

    const afterIdent = skipWs(src, pos)
    if (src[afterIdent] === '(') {
      pos = afterIdent + 1
      const args = []
      while (pos < src.length) {
        pos = skipWs(src, pos)
        if (pos >= src.length) break
        if (src[pos] === ')') {
          pos++
          break
        }
        const [val, np] = parseValue(src, pos)
        args.push(val)
        pos = skipWs(src, np)
        if (src[pos] === ',') pos++
        else if (src[pos] === ')') {
          pos++
          break
        } else if (np === pos) pos++
      }
      return [{ __openuiType: ident, args }, pos]
    }
    return [{ __openuiRef: ident }, pos]
  }

  return [null, pos + 1]
}

function resolveAstNode(node, symbols, seen = new Set()) {
  if (node == null) return null
  if (Array.isArray(node)) {
    return node.map((item) => resolveAstNode(item, symbols, seen))
  }
  if (typeof node === 'object') {
    if (node.__openuiRef) {
      const name = node.__openuiRef
      if (seen.has(name) || !(name in symbols)) return null
      const nextSeen = new Set(seen)
      nextSeen.add(name)
      return resolveAstNode(symbols[name], symbols, nextSeen)
    }
    if (node.__openuiType) {
      const type = String(node.__openuiType)
      if (!ALLOWED_OPENUI_COMPONENTS.has(type)) return null
      return {
        type,
        args: (node.args || []).map((arg) => resolveAstNode(arg, symbols, seen)),
      }
    }
    return node
  }
  return node
}

export function parseOpenUiProgram(source) {
  const clean = String(source || '')
    .replace(/^\s*```(?:openui|txt|lang)?\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim()
  if (!clean) return { root: null }

  const lines = clean.split(/\r?\n/)
  const symbols = {}
  const order = []
  let buffer = ''

  for (const rawLine of lines) {
    const trimmed = rawLine.trim()
    if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('#')) continue
    buffer = buffer ? `${buffer} ${trimmed}` : trimmed
    // Flush if brackets balance or no open paren/bracket
    const opens = (buffer.match(/[\(\[\{]/g) || []).length
    const closes = (buffer.match(/[\)\]\}]/g) || []).length
    if (opens <= closes) {
      const eqMatch = buffer.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*([\s\S]+)$/)
      if (eqMatch) {
        const [, id, rhs] = eqMatch
        const [parsed] = parseValue(rhs, 0)
        if (parsed !== null) {
          symbols[id] = parsed
          order.push(id)
        }
      }
      buffer = ''
    }
  }

  if (buffer) {
    const eqMatch = buffer.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*([\s\S]+)$/)
    if (eqMatch) {
      const [, id, rhs] = eqMatch
      const [parsed] = parseValue(rhs, 0)
      if (parsed !== null) {
        symbols[id] = parsed
        order.push(id)
      }
    }
  }

  const rootKey = 'root' in symbols ? 'root' : order[0]
  if (!rootKey) {
    // Support bare root expression without assignment
    const [direct] = parseValue(clean, 0)
    const resolved = resolveAstNode(direct, symbols)
    return { root: resolved && resolved.type ? resolved : null }
  }

  return { root: resolveAstNode(symbols[rootKey], symbols) }
}
