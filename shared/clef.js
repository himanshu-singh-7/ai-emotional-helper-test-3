import { Chess } from 'chess.js'

export const EXPERIENTIAL_BASE_URL = 'https://api.experientiallabs.ai/v1'
export const CLEF_MODEL = 'clef'

const VALID_MOODS = new Set(['calm', 'anxious', 'low', 'angry', 'hopeful', 'overwhelmed', 'okay'])
const VALID_APPROACHES = new Set(['listen', 'steady', 'honest'])
const VALID_GAMES = new Set(['none', 'chess', 'rps', 'quiz'])
const VALID_REGISTERS = new Set(['casual', 'guarded', 'raw', 'playful'])
const VALID_EMOJI_POLICIES = new Set(['none', 'mirror_light', 'warm_light'])
const VALID_CANVAS = new Set(['none', 'presentation', 'quiz'])

export function messageText(m) {
  if (!m) return ''
  let base = ''
  if (typeof m.content === 'string') {
    base = m.content
  } else if (Array.isArray(m.content)) {
    base = m.content
      .filter((p) => p?.type === 'text' && typeof p.text === 'string')
      .map((p) => p.text)
      .join('\n')
  }
  if (Array.isArray(m.attachments) && m.attachments.length > 0) {
    const attNotes = m.attachments
      .map((a) =>
        a?.kind === 'image'
          ? `[Attached image: ${a.name || 'image'}]`
          : `[Attached file: ${a?.name || 'document'}${a?.text ? ` — ${String(a.text).slice(0, 350)}` : ''}]`
      )
      .join('\n')
    base = base ? `${base}\n${attNotes}` : attNotes
  }
  return base
}

export function detectCanvasIntent(text = '') {
  const lower = String(text).toLowerCase()
  if (
    /\b(make|create|build|generate|write|design|turn\b.*\binto|put together|prep)\b[\s\S]{0,40}\b(presentation|slides?|slide deck|pitch deck|deck|powerpoint|ppt)\b|\b(presentation|slides?|slide deck)\s+(on|about|for|from)\b/i.test(
      lower
    )
  ) {
    return 'presentation'
  }
  if (
    /\b(make|create|build|generate|give|take|start|run)\b[\s\S]{0,40}\b(quiz|practice test|mock test|practice questions|mcq|test me|quiz me)\b|\b(quiz me|test me|test my knowledge)\b/i.test(
      lower
    )
  ) {
    return 'quiz'
  }
  return 'none'
}

const HOT_ANGER_EMOJI_RE = /[🤬😡😠💢😤🖕]/u
const IRRITATED_EMOJI_RE = /[🙄😒]/u
const MASKED_EMOJI_RE = /[🙃🫠💀☠️🤡]/u
const LOW_EMOJI_RE = /[😔😞💔🥀🥺😢😿]/u
const ANXIOUS_EMOJI_RE = /[😰😨😱🫨🤯😵‍💫]/u
const EXHAUSTED_EMOJI_RE = /[😮‍💨😩😫]/u
const HOPEFUL_EMOJI_RE = /[🥹😌✨🎉🙌🫶🤍🫂❤️😊]/u
const ANY_EMOJI_RE = /\p{Extended_Pictographic}/u

function computeEmojiPolicy({ angerScore, userUsedEmoji, register, mood }) {
  if (angerScore >= 0.78) return 'none'
  if (register === 'guarded' && mood === 'angry') return 'none'
  if (userUsedEmoji) return 'mirror_light'
  return 'warm_light'
}

function detectRegister(text, mood, angerScore) {
  const trimmed = text.trim()
  if (/\b(chess|rps|rock paper|quiz|trivia|riddle|lol|lmao|haha)\b/i.test(trimmed) && angerScore < 0.45) {
    return 'playful'
  }
  if (trimmed.length <= 24 && /\b(fine|ok|okay|idk|whatever|nothing|nm|good)\b/i.test(trimmed)) {
    return 'guarded'
  }
  if (trimmed.length > 180 || mood === 'anxious' || angerScore >= 0.72) {
    return 'raw'
  }
  return 'casual'
}

export function getClefKey(env = {}) {
  return (
    env.EXPERIENTIAL_API_KEY ||
    env.CLEF_API_KEY ||
    (typeof process !== 'undefined' ? process.env?.EXPERIENTIAL_API_KEY || process.env?.CLEF_API_KEY : '') ||
    ''
  ).trim()
}

function extractJsonObject(text) {
  if (!text) return null
  const cleaned = text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim()
  const match = cleaned.match(/\{[\s\S]*\}/)
  if (!match) return null
  try {
    return JSON.parse(match[0])
  } catch {
    return null
  }
}

export function heuristicPredictState(messages) {
  const lastMsg = [...messages].reverse().find((m) => m.role === 'user')
  const lastUser = messageText(lastMsg)
  const lower = lastUser.toLowerCase()
  const userUsedEmoji = ANY_EMOJI_RE.test(lastUser)
  const wantCanvas = detectCanvasIntent(lastUser)

  const hotAngryPatterns =
    /\b(angry|mad|furious|pissed|hate|unfair|stupid|idiots?|sick of|fed up|bullshit|wtf|shut up|rage|fuming)\b/i
  const mildAngryPatterns = /\b(annoying|frustrat|irritat|seriously|unbelievable|ugh|done with)\b/i
  const anxiousPatterns =
    /\b(anxious|panic|worried|scared|nervous|can't breathe|cant breathe|racing|heart|overthink|freaking out|terrified|spiraling)\b/i
  const overwhelmedPatterns =
    /\b(overwhelmed|too much|drowning|burnout|burnt out|exhausted|piling up|frozen|paralyzed|can't cope|cant cope|cooked|fried|drained)\b/i
  const lowPatterns =
    /\b(sad|empty|numb|lonely|alone|hopeless|worthless|tired of|crying|depressed|heavy|failed|behind everyone|miss them|heartbroken)\b/i
  const hopefulPatterns =
    /\b(good news|happy|proud|passed|relief|better today|went well|grateful|excited|hopeful|finally)\b/i
  const maskedPhrasePatterns =
    /\b(i'?m fine|im fine|it'?s fine|its fine|all good|whatever|idk anymore|haha.*(fail|cooked|crying|dead|broke|tired))\b/i

  const hasHotAnger =
    hotAngryPatterns.test(lower) ||
    HOT_ANGER_EMOJI_RE.test(lastUser) ||
    (lastUser.length > 8 && lastUser === lastUser.toUpperCase() && /[A-Z]/.test(lastUser))
  const hasMildAnger = mildAngryPatterns.test(lower) || IRRITATED_EMOJI_RE.test(lastUser)
  const hasMaskedSignal =
    MASKED_EMOJI_RE.test(lastUser) ||
    maskedPhrasePatterns.test(lower) ||
    (/🙂/u.test(lastUser) && /\b(fine|ok|okay|great|sure|whatever)\b/i.test(lower))
  const hasCryingEmoji = /😭/u.test(lastUser)
  const cryingAsHumor = hasCryingEmoji && /\b(lol|lmao|bro|fr|dead|cooked)\b/i.test(lower) && !lowPatterns.test(lower)

  let mood = 'okay'
  let angerScore = 0.1
  let approach = 'steady'
  let inviteBreathing = false
  let inviteGame = 'none'
  let options = []
  let subtext = ''

  if (hasHotAnger) {
    mood = 'angry'
    angerScore = 0.84
    approach = 'listen'
    inviteBreathing = true
    subtext = 'heated frustration; wants to feel heard without being lectured'
  } else if (hasMildAnger) {
    mood = 'angry'
    angerScore = 0.58
    approach = 'listen'
    subtext = 'simmering irritation or feeling dismissed'
  } else if (overwhelmedPatterns.test(lower) || ANXIOUS_EMOJI_RE.test(lastUser) && /\b(deadline|exam|work|too much|late)\b/i.test(lower)) {
    mood = 'overwhelmed'
    angerScore = 0.22
    approach = 'steady'
    inviteBreathing = true
    options = ['Pick one tiny step', 'Just let me vent', 'Quick brain break']
    subtext = 'mentally overloaded and stuck under too many demands'
  } else if (anxiousPatterns.test(lower) || ANXIOUS_EMOJI_RE.test(lastUser)) {
    mood = 'anxious'
    angerScore = 0.18
    approach = 'listen'
    inviteBreathing = true
    options = ['Talk it through', '1-minute breathing reset', 'Calm game distraction']
    subtext = 'nervous system revved up; needs grounding and smaller horizon'
  } else if (lowPatterns.test(lower) || LOW_EMOJI_RE.test(lastUser) || (hasCryingEmoji && !cryingAsHumor)) {
    mood = 'low'
    angerScore = 0.12
    approach = 'listen'
    subtext = 'carrying quiet heaviness or sadness'
  } else if (hasMaskedSignal || EXHAUSTED_EMOJI_RE.test(lastUser) || cryingAsHumor) {
    mood = 'overwhelmed'
    angerScore = 0.25
    approach = 'listen'
    subtext = 'using humor, irony, or minimalism to cover real tiredness'
  } else if (hopefulPatterns.test(lower) || HOPEFUL_EMOJI_RE.test(lastUser)) {
    mood = 'hopeful'
    angerScore = 0.06
    approach = 'steady'
    subtext = 'genuine relief or bright spot'
  }

  if (wantCanvas !== 'none') {
    inviteGame = 'none'
  } else if (/\bchess\b/i.test(lower)) inviteGame = 'chess'
  else if (/\b(rock paper|scissors|rps)\b/i.test(lower)) inviteGame = 'rps'
  else if (/\b(quiz|trivia|riddle)\b/i.test(lower)) inviteGame = 'quiz'
  else if (/\b(bored|play a game|distract me|brain break|game)\b/i.test(lower)) inviteGame = 'chess'

  if (/\b(honest|truth|be real|real with me|reality check|am i wrong)\b/i.test(lower)) {
    approach = 'honest'
  }

  const register = detectRegister(lastUser, mood, angerScore)
  const emojiPolicy = computeEmojiPolicy({ angerScore, userUsedEmoji, register, mood })

  return {
    mood,
    angerScore,
    approach,
    register,
    masked: Boolean(hasMaskedSignal),
    subtext,
    emojiPolicy,
    userUsedEmoji,
    wantCanvas,
    needCheckIn: options.length > 0 && wantCanvas === 'none',
    options: wantCanvas === 'none' ? options : [],
    inviteGame,
    inviteBreathing,
    source: 'heuristic',
  }
}

/**
 * Uses Experiential Labs `clef` model to automatically predict student mood (including anger & emoji subtext),
 * decide whether they need listening vs honest friend feedback, and decide when to offer
 * selectable options or invite a game/breathing break.
 */
export async function predictStudentState({ messages, env = {} }) {
  const apiKey = getClefKey(env)
  const fallback = heuristicPredictState(messages)
  if (!apiKey) return fallback

  const recent = messages.slice(-8).map((m) => ({
    role: m.role,
    content: messageText(m).slice(0, 800),
  }))

  const system = `You are Clef, the emotional & subtext decision model for Ocita, a human-sounding companion for students.
Analyze the student's latest message in conversation context—including words, punctuation, texting register, attachments, and EMOJIS—and output ONLY a compact JSON object with these exact keys:
{
  "mood": "calm" | "anxious" | "low" | "angry" | "hopeful" | "overwhelmed" | "okay",
  "angerScore": number between 0 and 1,
  "approach": "listen" | "steady" | "honest",
  "register": "casual" | "guarded" | "raw" | "playful",
  "masked": boolean,
  "subtext": "short 4-12 word read of what is underneath",
  "emojiPolicy": "none" | "mirror_light" | "warm_light",
  "wantCanvas": "none" | "presentation" | "quiz",
  "needCheckIn": boolean,
  "options": array of 0 to 3 very short clickable student replies (only when a choice genuinely reduces friction),
  "inviteGame": "none" | "chess" | "rps" | "quiz",
  "inviteBreathing": boolean
}
Rules:
- Decode emojis accurately:
  * 🙃 🫠 💀 ☠️ 🤡 or dry 🙂 with "fine/good/lol" often mean masked burnout, dark humor, or quiet overwhelm (masked=true, NOT happy).
  * 🤬 😡 😠 💢 😤 🙄 😒 signal anger/irritation. Calibrate angerScore: 0.0-0.25 calm, 0.30-0.54 mild edge, 0.55-0.74 clear anger/sarcasm, 0.75-1.0 high heat/rage.
  * 😭 can mean real grief/distress OR stressed exaggeration ("so cooked 😭")—use surrounding words.
  * 😰 😨 😱 🫨 🤯 😵‍💫 signal panic/overwhelm; 😔 💔 🥺 😢 signal sadness/low energy; 🫂 🤍 🥹 ✨ signal warmth/relief.
- wantCanvas:
  * "presentation" if the student asks to make/create/build slides, a presentation, or a deck.
  * "quiz" if the student asks to make/take a study quiz, practice test, or be quizzed on a topic or uploaded file.
  * Otherwise "none".
- When wantCanvas is "presentation" or "quiz", keep inviteGame="none" and options=[].
- Choose approach="listen" when raw, angry, masked, or exhausted; "honest" only when stuck in self-sabotage or asking for a real take; otherwise "steady".
- emojiPolicy: "none" when angerScore >= 0.78 or very heavy/guarded anger; "mirror_light" when student uses emojis; otherwise "warm_light".
- Set inviteGame ONLY if wantCanvas="none" AND they ask for a game/break OR seem burnt out/stuck and a playful distraction would genuinely help.
- Set inviteBreathing=true when anxiety, panic, overwhelm, or high anger appears.
- Keep options empty [] unless a quick choice really helps a tired student.`

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 7000)

  try {
    const res = await fetch(`${EXPERIENTIAL_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: CLEF_MODEL,
        temperature: 0.15,
        max_tokens: 280,
        messages: [
          { role: 'system', content: system },
          ...recent,
        ],
      }),
      signal: controller.signal,
    })

    if (!res.ok) return fallback
    const data = await res.json()
    const raw = data?.choices?.[0]?.message?.content || ''
    const parsed = extractJsonObject(raw)
    if (!parsed) return fallback

    const mood = VALID_MOODS.has(parsed.mood) ? parsed.mood : fallback.mood
    const angerScore =
      typeof parsed.angerScore === 'number'
        ? Math.max(0, Math.min(1, parsed.angerScore))
        : mood === 'angry'
          ? 0.75
          : fallback.angerScore
    const approach = VALID_APPROACHES.has(parsed.approach) ? parsed.approach : fallback.approach
    const register = VALID_REGISTERS.has(parsed.register) ? parsed.register : fallback.register
    const masked = typeof parsed.masked === 'boolean' ? parsed.masked : fallback.masked
    const subtext =
      typeof parsed.subtext === 'string' && parsed.subtext.trim()
        ? parsed.subtext.trim().slice(0, 120)
        : fallback.subtext
    const emojiPolicy = VALID_EMOJI_POLICIES.has(parsed.emojiPolicy)
      ? angerScore >= 0.78
        ? 'none'
        : parsed.emojiPolicy
      : fallback.emojiPolicy
    const wantCanvas = VALID_CANVAS.has(parsed.wantCanvas)
      ? parsed.wantCanvas
      : fallback.wantCanvas
    const inviteGame =
      wantCanvas !== 'none'
        ? 'none'
        : VALID_GAMES.has(parsed.inviteGame)
          ? parsed.inviteGame
          : fallback.inviteGame
    const options =
      wantCanvas !== 'none'
        ? []
        : Array.isArray(parsed.options)
          ? parsed.options
              .filter((o) => typeof o === 'string' && o.trim().length > 0)
              .slice(0, 3)
              .map((o) => o.trim().slice(0, 48))
          : []

    return {
      mood,
      angerScore,
      approach,
      register,
      masked,
      subtext,
      emojiPolicy,
      userUsedEmoji: fallback.userUsedEmoji,
      wantCanvas,
      needCheckIn: Boolean(parsed.needCheckIn && options.length > 0),
      options,
      inviteGame,
      inviteBreathing: Boolean(parsed.inviteBreathing),
      source: 'clef',
    }
  } catch {
    return fallback
  } finally {
    clearTimeout(timer)
  }
}

const PIECE_VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 }

function evaluateBoard(game) {
  if (game.isCheckmate()) {
    return game.turn() === 'w' ? -99999 : 99999
  }
  if (game.isDraw()) return 0

  const board = game.board()
  let score = 0
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c]
      if (!piece) continue
      const centerBonus = r >= 2 && r <= 5 && c >= 2 && c <= 5 ? 12 : 0
      const val = (PIECE_VALUE[piece.type] || 0) + centerBonus
      score += piece.color === 'b' ? val : -val
    }
  }
  return score
}

export function fallbackChessMove(game) {
  const moves = game.moves({ verbose: true })
  if (!moves.length) return null

  let bestMove = moves[0]
  let bestScore = -Infinity

  for (const move of moves) {
    game.move(move)
    if (game.isCheckmate()) {
      game.undo()
      return move
    }
    const replies = game.moves({ verbose: true })
    let score
    if (!replies.length) {
      score = evaluateBoard(game)
    } else {
      let worstReply = Infinity
      for (const reply of replies) {
        game.move(reply)
        const s = evaluateBoard(game)
        game.undo()
        if (s < worstReply) worstReply = s
      }
      score = worstReply
    }
    game.undo()
    score += (Math.random() - 0.5) * 6
    if (score > bestScore) {
      bestScore = score
      bestMove = move
    }
  }
  return bestMove
}

function matchLegalMove(game, candidate) {
  if (!candidate || typeof candidate !== 'string') return null
  const clean = candidate.trim()
  const verbose = game.moves({ verbose: true })

  // Exact SAN match (case-sensitive then insensitive)
  const sanExact = verbose.find((m) => m.san === clean)
  if (sanExact) return sanExact
  const sanInsensitive = verbose.find((m) => m.san.toLowerCase() === clean.toLowerCase())
  if (sanInsensitive) return sanInsensitive

  // UCI match like e7e5 or e7e5q
  const uciMatch = verbose.find(
    (m) => `${m.from}${m.to}${m.promotion || ''}`.toLowerCase() === clean.toLowerCase()
  )
  if (uciMatch) return uciMatch

  return null
}

/**
 * Plays a Black chess move using Experiential Labs `clef` (validated by chess.js),
 * falling back cleanly to 2-ply minimax if Clef is unconfigured or returns an illegal move.
 */
export async function chooseChessMoveWithClef({ fen, mood, env = {} }) {
  const game = new Chess(fen)
  if (game.isGameOver()) {
    return { error: 'Game is already over' }
  }

  const legalMoves = game.moves()
  if (!legalMoves.length) {
    return { error: 'No legal moves available' }
  }

  const apiKey = getClefKey(env)
  let chosen = null
  let comment = ''
  let source = 'engine'

  if (apiKey) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 8000)
    try {
      const res = await fetch(`${EXPERIENTIAL_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: CLEF_MODEL,
          temperature: 0.35,
          max_tokens: 140,
          messages: [
            {
              role: 'system',
              content: `You are Ocita playing Black in a friendly chess game with a student (mood: ${mood || 'calm'}).
Pick ONE legal move from the provided list—play smart and fun, not robotic.
Respond ONLY with JSON: {"move": "<exact SAN from legalMoves>", "comment": "<one warm friendly sentence under 14 words>"}`,
            },
            {
              role: 'user',
              content: `FEN: ${fen}\nLegal moves: ${legalMoves.join(', ')}`,
            },
          ],
        }),
        signal: controller.signal,
      })

      if (res.ok) {
        const data = await res.json()
        const raw = data?.choices?.[0]?.message?.content || ''
        const parsed = extractJsonObject(raw)
        if (parsed?.move) {
          const matched = matchLegalMove(game, parsed.move)
          if (matched) {
            chosen = matched
            source = 'clef'
            if (typeof parsed.comment === 'string' && parsed.comment.trim()) {
              comment = parsed.comment.trim().slice(0, 140)
            }
          }
        }
      }
    } catch {
      /* fall back cleanly to chess.js engine */
    } finally {
      clearTimeout(timer)
    }
  }

  if (!chosen) {
    chosen = fallbackChessMove(game)
  }

  const applied = game.move(chosen)
  if (!comment) {
    if (game.isCheckmate()) comment = 'Checkmate! Good game—want another board whenever?'
    else if (game.inCheck()) comment = 'Check! Take your time finding a safe square.'
    else if (applied.captured) comment = 'Had to snag that piece. Your move.'
    else comment = 'Your turn. No rush at all.'
  }

  return {
    san: applied.san,
    from: applied.from,
    to: applied.to,
    fen: game.fen(),
    comment,
    inCheck: game.inCheck(),
    gameOver: game.isGameOver(),
    isCheckmate: game.isCheckmate(),
    isDraw: game.isDraw(),
    turn: game.turn(),
    source,
  }
}

export function heuristicExtractMemories(messages) {
  const lastUser = messageText([...messages].reverse().find((m) => m.role === 'user'))
  const extracted = []

  const nameMatch = lastUser.match(/\b(?:my name is|i am called|call me|this is)\s+([A-Z][a-zA-Z'-]{1,24})\b/i)
  if (nameMatch?.[1]) {
    const candidate = nameMatch[1].trim()
    if (!/^(just|tired|stressed|angry|sad|okay|fine|here|sorry)$/i.test(candidate)) {
      extracted.push({
        category: 'identity',
        key: 'preferred_name',
        value: candidate[0].toUpperCase() + candidate.slice(1),
      })
    }
  }

  const studyMatch = lastUser.match(/\b(?:i(?:'m| am) studying|my major is|i study)\s+([^.,!?\n]{2,45})/i)
  if (studyMatch?.[1]) {
    extracted.push({
      category: 'study',
      key: 'field_of_study',
      value: studyMatch[1].trim(),
    })
  }

  const examMatch = lastUser.match(/\b(?:exam|midterm|final|test|assignment|thesis)\s+(?:on|in|for)\s+([^.,!?\n]{2,45})/i)
  if (examMatch?.[1]) {
    extracted.push({
      category: 'study',
      key: 'recent_academic_focus',
      value: examMatch[1].trim(),
    })
  }

  return extracted
}

/**
 * Extracts durable student facts (name, study major, key people, recurring stressors, wins,
 * calming preferences) using `clef` so Ocita remembers them across separate chats.
 */
export async function extractStudentMemories({ messages, existingMemories = [], env = {} }) {
  const fallback = heuristicExtractMemories(messages)
  const apiKey = getClefKey(env)
  if (!apiKey) return fallback

  const lastUser = messageText([...messages].reverse().find((m) => m.role === 'user'))
  if (!lastUser.trim()) return []

  const existingSummary = existingMemories
    .slice(0, 15)
    .map((m) => `${m.key}: ${m.value}`)
    .join('\n')

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 6000)

  try {
    const res = await fetch(`${EXPERIENTIAL_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: CLEF_MODEL,
        temperature: 0.1,
        max_tokens: 220,
        messages: [
          {
            role: 'system',
            content: `Extract durable personal facts from the student's latest message so Ocita remembers them across future chats.
Existing memories:
${existingSummary || '(none yet)'}

Output ONLY JSON:
{"memories": [{"category": "identity|study|people|preference|struggle|win|fact", "key": "snake_case_key", "value": "short concise value"}]}
Rules:
- Always capture preferred_name if they share their name or nickname.
- Capture major/courses, important people (friend/partner/family role), recurring struggles, or what helps them calm down.
- Skip fleeting feelings like "tired today" unless it's a durable fact.
- Return {"memories": []} if there are no new durable facts.`,
          },
          { role: 'user', content: lastUser.slice(0, 1500) },
        ],
      }),
      signal: controller.signal,
    })

    if (!res.ok) return fallback
    const data = await res.json()
    const raw = data?.choices?.[0]?.message?.content || ''
    const parsed = extractJsonObject(raw)
    if (!Array.isArray(parsed?.memories)) return fallback

    const merged = [...parsed.memories]
    for (const f of fallback) {
      if (!merged.some((m) => m?.key === f.key)) merged.push(f)
    }
    return merged.slice(0, 6)
  } catch {
    return fallback
  } finally {
    clearTimeout(timer)
  }
}
