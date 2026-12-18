/**
 * HyperFrames-inspired Video Linter & Auto-Healer for Ocita Studio.
 *
 * Catches common LLM code mistakes (missing `api.clear()`, `module.exports`,
 * accidental TypeScript annotations, unclosed braces/parens on truncation,
 * or missing image rendering directives) before execution.
 */

const EXPLICIT_IMAGE_CALL_RE = /\bapi\.(image|logo|avatar|collage|composeScene)\s*\(/

export function stripStrayModuleSyntax(code) {
  return String(code || '')
    .replace(/```(?:js|javascript|ts|typescript)?/gi, '')
    .replace(/```/g, '')
    .replace(/^\s*export\s+default\s+/gm, '')
    .replace(/^\s*export\s+/gm, '')
    .replace(/^\s*module\.exports\s*=\s*/gm, '')
    .trim()
}

export function balanceTrailingDelimiters(code) {
  const src = String(code || '').trim()
  if (!src) return ''

  let inStr = null
  let escaped = false
  let inLineComment = false
  let inBlockComment = false
  const stack = []

  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    const next = src[i + 1]

    if (inLineComment) {
      if (ch === '\n') inLineComment = false
      continue
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false
        i++
      }
      continue
    }
    if (inStr) {
      if (escaped) {
        escaped = false
        continue
      }
      if (ch === '\\') {
        escaped = true
        continue
      }
      if (ch === inStr) inStr = null
      continue
    }

    if (ch === '/' && next === '/') {
      inLineComment = true
      i++
      continue
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true
      i++
      continue
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      inStr = ch
      continue
    }

    if (ch === '{' || ch === '(' || ch === '[') {
      stack.push(ch)
    } else if (ch === '}' && stack[stack.length - 1] === '{') {
      stack.pop()
    } else if (ch === ')' && stack[stack.length - 1] === '(') {
      stack.pop()
    } else if (ch === ']' && stack[stack.length - 1] === '[') {
      stack.pop()
    }
  }

  // Do not repair broken string literals indiscriminately; leave caller's line trimmer to handle it
  if (inStr || stack.length > 4) return src

  const closing = [...stack]
    .reverse()
    .map((c) => (c === '{' ? '\n}' : c === '(' ? ')' : ']'))
    .join('')

  return closing ? `${src}${closing}` : src
}

export function repairVideoCode(rawCode, { ensureClear = true } = {}) {
  let code = stripStrayModuleSyntax(rawCode)
  if (!code) return ''

  // Map stray TypeScript parameter types on top-level `function render(ctx: any, api: any)`
  code = code.replace(
    /function\s+(render|draw|renderFrame|drawFrame|renderScene)\s*\(\s*([A-Za-z_$][\w$]*)\s*:[^,)]+,\s*([A-Za-z_$][\w$]*)\s*:[^)]+\)/g,
    'function $1($2, $3)'
  )

  if (
    ensureClear &&
    !/\bapi\.clear\s*\(/.test(code) &&
    !/\bfunction\s+(render|draw|renderFrame|drawFrame|renderScene)\b/.test(code)
  ) {
    code = `api.clear();\n${code}`
  }

  return code
}

export function lintVideoArtifact({ scenes = [], code = '', images = [] } = {}) {
  const warnings = []
  const cleaned = repairVideoCode(code, { ensureClear: false })
  const usesImages = EXPLICIT_IMAGE_CALL_RE.test(cleaned)

  if (!cleaned) {
    warnings.push('empty_render_code')
  }
  if (Array.isArray(images) && images.length > 0 && !usesImages) {
    warnings.push('grounded_images_unused_in_code')
  }
  if (!Array.isArray(scenes) || scenes.length === 0) {
    warnings.push('missing_scenes')
  }

  return {
    repairedCode: repairVideoCode(cleaned, { ensureClear: true }),
    usesImages,
    warnings,
  }
}
