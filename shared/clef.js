import { Chess } from 'chess.js'

export const EXPERIENTIAL_BASE_URL = 'https://api.experientiallabs.ai/v1'
export const CLEF_MODEL = 'clef'
export const GEMINI_DECISIONS_URL = 'https://generativelanguage.googleapis.com/v1beta/decisions'
export const GEMINI_DECISION_MODEL = 'gemini-decision-1'

const VALID_MOODS = new Set(['calm', 'anxious', 'low', 'angry', 'hopeful', 'overwhelmed', 'okay'])
const VALID_APPROACHES = new Set(['listen', 'steady', 'honest'])
const VALID_GAMES = new Set(['none', 'chess', 'rps', 'quiz'])
const VALID_REGISTERS = new Set(['casual', 'guarded', 'raw', 'playful'])
const VALID_EMOJI_POLICIES = new Set(['none', 'mirror_light', 'warm_light'])
const VALID_CANVAS = new Set(['none', 'presentation', 'quiz', 'video'])
const VALID_COGNITIVE_PATTERNS = new Set([
  'none',
  'catastrophizing',
  'all_or_nothing',
  'mind_reading',
  'emotional_reasoning',
  'avoidance',
  'self_sabotage',
])
const VALID_BAD_PLAN_RISK = new Set(['none', 'low', 'high'])
const VALID_TRAJECTORY = new Set(['rising', 'cooling', 'steady'])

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
    /\b(make|create|build|generate|code|program|render|animate|produce|write|design|turn\b.*\binto)\b[\s\S]{0,48}\b(programmatic(?:al)?\s+video|explainer\s+video|animated\s+video|video\s+explainer|video|animation|motion\s+graphic)\b|\b(explain|teach|show|visualize|illustrate)\b[\s\S]{0,60}\b(with|via|using|as|in|by)\s+(?:a|an|coding)?\s*(?:programmatic(?:al)?\s+|animated\s+|coded\s+)?(video|animation)\b|\b(video|animation)\s+(explaining|about|on|for|of)\b|\bcan you animate\b|\banimate (how|why|what|the)\b/i.test(
      lower
    )
  ) {
    return 'video'
  }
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
  if (angerScore >= 0.85) return 'none'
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

export function getClefModel(env = {}) {
  return (
    (
      env.EXPERIENTIAL_MODEL ||
      env.CLEF_MODEL ||
      (typeof process !== 'undefined' ? process.env?.EXPERIENTIAL_MODEL || process.env?.CLEF_MODEL : '') ||
      CLEF_MODEL
    ).trim() || CLEF_MODEL
  )
}

export function getGeminiDecisionKey(env = {}) {
  return (
    env.GEMINI_API_KEY ||
    env.GOOGLE_AI_API_KEY ||
    (typeof process !== 'undefined'
      ? process.env?.GEMINI_API_KEY || process.env?.GOOGLE_AI_API_KEY
      : '') ||
    ''
  ).trim()
}

export function getGeminiDecisionModel(env = {}) {
  return (
    (
      env.GEMINI_DECISION_MODEL ||
      (typeof process !== 'undefined' ? process.env?.GEMINI_DECISION_MODEL : '') ||
      GEMINI_DECISION_MODEL
    ).trim() || GEMINI_DECISION_MODEL
  )
}

async function callGeminiDecisions({ cleanState, questions, apiKey, model, signal }) {
  try {
    const res = await fetch(GEMINI_DECISIONS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        model,
        input: cleanState,
        questions,
      }),
      signal,
    })
    if (!res.ok) return null
    const data = await res.json().catch(() => null)
    return data?.answers && typeof data.answers === 'object' ? data.answers : null
  } catch {
    return null
  }
}

async function callExperientialSystemOne({ cleanState, questions, apiKey, model, signal }) {
  try {
    const res = await fetch(`${EXPERIENTIAL_BASE_URL}/systemone`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        state: cleanState,
        questions,
      }),
      signal,
    })
    if (!res.ok) return null
    const data = await res.json().catch(() => null)
    return data?.answers && typeof data.answers === 'object' ? data.answers : null
  } catch {
    return null
  }
}

/**
 * Routes single-pass System One classification across Experiential Labs (`clef`)
 * and Google Gemini Decisions (`gemini-decision-1` -> `gemini-decision-2`).
 * - `prefer: 'experiential'` (default for user emotion/mood understanding) uses Clef first.
 * - `prefer: 'gemini'` (used for browser element routing) tries Decision 1 then Decision 2 first.
 */
export async function callSystemOne({
  state,
  questions,
  env = {},
  timeoutMs = 2600,
  prefer = 'experiential',
  geminiModels,
}) {
  const cleanState = typeof state === 'string' ? state.trim() : ''
  if (!cleanState || !questions || typeof questions !== 'object') return null

  const geminiKey = getGeminiDecisionKey(env)
  const clefKey = getClefKey(env)
  if (!geminiKey && !clefKey) return null

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  const runExperiential = async () => {
    if (!clefKey) return null
    return callExperientialSystemOne({
      cleanState,
      questions,
      apiKey: clefKey,
      model: getClefModel(env),
      signal: controller.signal,
    })
  }

  const runGemini = async () => {
    if (!geminiKey) return null
    const envModel = getGeminiDecisionModel(env)
    const order =
      Array.isArray(geminiModels) && geminiModels.length > 0
        ? geminiModels
        : envModel === 'gemini-decision-2'
          ? ['gemini-decision-2', 'gemini-decision-1']
          : ['gemini-decision-1', 'gemini-decision-2']
    for (const m of order) {
      const ans = await callGeminiDecisions({
        cleanState,
        questions,
        apiKey: geminiKey,
        model: m,
        signal: controller.signal,
      })
      if (ans) return ans
    }
    return null
  }

  try {
    if (prefer === 'gemini') {
      return (await runGemini()) || (await runExperiential())
    }
    return (await runExperiential()) || (await runGemini())
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

function readChoiceAnswer(answers, id, validSet, fallbackValue) {
  const ans = answers?.[id]
  const val = ans?.choice ?? ans?.label ?? ans?.value
  return typeof val === 'string' && validSet.has(val) ? val : fallbackValue
}

function readNoulAnswer(answers, id, fallbackValue, threshold = 0.5) {
  const raw = answers?.[id]?.noul ?? answers?.[id]?.probability
  if (typeof raw === 'boolean') return raw
  return typeof raw === 'number' && Number.isFinite(raw) ? raw >= threshold : fallbackValue
}

function readScoreAnswer(answers, id, maxIndex, fallbackValue) {
  const raw = answers?.[id]?.score ?? answers?.[id]?.value
  if (typeof raw !== 'number' || !Number.isFinite(raw) || maxIndex <= 0) return fallbackValue
  return Math.max(0, Math.min(1, raw / maxIndex))
}

export function computeGuidanceDecision({
  angerScore = 0,
  badPlanRisk = 'none',
  cognitivePattern = 'none',
  ruptureDetected = false,
  approach = 'steady',
}) {
  const safeRisk = VALID_BAD_PLAN_RISK.has(badPlanRisk) ? badPlanRisk : 'none'
  const safePattern = VALID_COGNITIVE_PATTERNS.has(cognitivePattern) ? cognitivePattern : 'none'
  const safeApproach = VALID_APPROACHES.has(approach) ? approach : 'steady'
  const safeAnger = typeof angerScore === 'number' && Number.isFinite(angerScore) ? angerScore : 0

  if (ruptureDetected) {
    return { approach: 'listen', shouldChallenge: false }
  }
  if (safeRisk === 'high') {
    return { approach: 'honest', shouldChallenge: true }
  }
  if (safeAnger >= 0.75) {
    return { approach: 'listen', shouldChallenge: false }
  }
  if (safeRisk === 'low' || safePattern !== 'none' || safeApproach === 'honest') {
    return { approach: 'honest', shouldChallenge: true }
  }
  return { approach: safeApproach, shouldChallenge: false }
}

function detectRupture(text) {
  return /\b(you don'?t (get|understand)|not (getting|understanding|hearing) me|you'?re not listening|you sound like (an? )?(ai|bot|therapist)|stop lecturing|you'?re taking their side|that wasn'?t helpful|you don'?t care)\b/i.test(
    text
  )
}

function detectCognitiveAndPlan(text) {
  let badPlanRisk = 'none'
  if (
    /\b(drop out|quit (college|school|uni)|text my ex|send (this|that) angry|tell them off|curse them out|burn (every )?bridge|skip all (my )?(finals|classes|exams)|fourth all[- ]?nighter|4th all[- ]?nighter|4 energy drinks)\b/i.test(
      text
    )
  ) {
    badPlanRisk = 'high'
  } else if (
    /\b(skip(ping)? (class|lecture|lab)|pull(ing)? an all[- ]?nighter|ignore the deadline|ghost (them|my group)|not going to study|cheat on)\b/i.test(
      text
    )
  ) {
    badPlanRisk = 'low'
  }

  let cognitivePattern = 'none'
  if (/\b(whole (degree|life|future) is over|ruined everything|always fail|never succeed|completely ruined)\b/i.test(text)) {
    cognitivePattern = 'all_or_nothing'
  } else if (/\b(hate me forever|fail everything|kick me out|worst case|doomed)\b/i.test(text)) {
    cognitivePattern = 'catastrophizing'
  } else if (/\b(everyone hates me|nobody likes me|they think i'?m (stupid|lazy|dumb)|professor hates me)\b/i.test(text)) {
    cognitivePattern = 'mind_reading'
  } else if (/\b(feel (like a failure|stupid|worthless|behind) so|means i'?m (dumb|lazy|broken))\b/i.test(text)) {
    cognitivePattern = 'emotional_reasoning'
  } else if (/\b(putting off|haven'?t opened|avoiding (the|my)|can'?t open my email)\b/i.test(text)) {
    cognitivePattern = 'avoidance'
  } else if (badPlanRisk !== 'none') {
    cognitivePattern = 'self_sabotage'
  }

  return { badPlanRisk, cognitivePattern }
}

function detectSearchIntent(text, wantCanvas, hasAttachments) {
  const trimmed = String(text || '').trim()
  if (!trimmed || trimmed.length < 8) return { needsSearch: false, searchQuery: '' }

  const explicitSearch =
    /\b(look up|search (for|up|online|web)|fact[- ]?check|is it true that|latest|current|recent|deadline for|fafsa|scholarship|visa rule|official policy|citations?|sources?|research on|study says)\b/i.test(
      trimmed
    )
  const studyTopicWithoutFiles = wantCanvas !== 'none' && !hasAttachments && trimmed.length >= 16

  if (!explicitSearch && !studyTopicWithoutFiles) {
    return { needsSearch: false, searchQuery: '' }
  }

  const query = trimmed
    .replace(/^(please\s+)?(can you\s+)?(look up|search for|search|fact check|check)\s+/i, '')
    .replace(/[?!.]+$/g, '')
    .trim()
    .slice(0, 140)

  return {
    needsSearch: Boolean(query),
    searchQuery: query,
  }
}

function computeTrajectory(messages) {
  const userMsgs = (Array.isArray(messages) ? messages : [])
    .filter((m) => m?.role === 'user')
    .slice(-3)
  if (userMsgs.length < 2) return 'steady'

  const heatScore = (txt) => {
    const t = String(txt || '')
    let score = 0
    if (HOT_ANGER_EMOJI_RE.test(t) || ANXIOUS_EMOJI_RE.test(t)) score += 2
    if (/\b(furious|pissed|panic|terrified|can't breathe|overwhelmed|wtf|hate|hopeless)\b/i.test(t)) score += 2
    if (/\b(better|calmer|thanks|okay|makes sense|fair)\b/i.test(t)) score -= 1
    return score
  }

  const prev = heatScore(messageText(userMsgs[userMsgs.length - 2]))
  const curr = heatScore(messageText(userMsgs[userMsgs.length - 1]))
  if (curr - prev >= 2) return 'rising'
  if (prev - curr >= 2) return 'cooling'
  return 'steady'
}

export function heuristicPredictState(messages) {
  const lastMsg = [...messages].reverse().find((m) => m.role === 'user')
  const lastUser = messageText(lastMsg)
  const lower = lastUser.toLowerCase()
  const userUsedEmoji = ANY_EMOJI_RE.test(lastUser)
  const wantCanvas = detectCanvasIntent(lastUser)
  const hasAttachments = Array.isArray(lastMsg?.attachments) && lastMsg.attachments.length > 0
  const ruptureDetected = detectRupture(lastUser)
  const { badPlanRisk, cognitivePattern } = detectCognitiveAndPlan(lastUser)
  const { needsSearch, searchQuery } = detectSearchIntent(lastUser, wantCanvas, hasAttachments)
  const trajectory = computeTrajectory(messages)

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
  const guidance = computeGuidanceDecision({
    angerScore,
    badPlanRisk,
    cognitivePattern,
    ruptureDetected,
    approach,
  })

  return {
    mood,
    angerScore,
    approach: guidance.approach,
    shouldChallenge: guidance.shouldChallenge,
    cognitivePattern,
    badPlanRisk,
    ruptureDetected,
    trajectory,
    needsSearch,
    searchQuery,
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

const SUBTEXT_LABELS = {
  none: '',
  exhausted_behind_humor: 'using humor or minimalism to cover real tiredness and overload',
  hurt_behind_anger: 'frustration protecting hurt, disrespect, or feeling unheard',
  fear_of_failure: 'worried about failing, falling behind, or letting people down',
  overloaded_freeze: 'mentally overloaded and stuck under too many demands',
  quiet_loneliness: 'carrying quiet heaviness, loneliness, or emotional fatigue',
  feeling_dismissed: 'feeling misunderstood, lectured, or not genuinely heard',
  seeking_honest_check: 'wants a direct, honest reality check without sugarcoating',
  avoidance_dread: 'dodging a stressful task to escape the dread of facing it',
  genuine_relief: 'genuine relief, pride, or a meaningful bright spot',
  playful_break: 'looking for light banter or a low-pressure mental break',
}
const VALID_SUBTEXT_THEMES = new Set(Object.keys(SUBTEXT_LABELS))

function deriveSearchQuery(text) {
  return String(text || '')
    .trim()
    .replace(/^(please\s+)?(can you\s+)?(look up|search for|search|fact check|check)\s+/i, '')
    .replace(/[?!.]+$/g, '')
    .trim()
    .slice(0, 140)
}

function defaultCheckInOptions(mood) {
  if (mood === 'overwhelmed') {
    return ['Pick one tiny step', 'Just let me vent', 'Quick brain break']
  }
  if (mood === 'anxious') {
    return ['Talk it through', '1-minute breathing reset', 'Calm game distraction']
  }
  if (mood === 'angry') {
    return ['Just let me vent', 'Talk through what happened', 'Take a quick breather']
  }
  return ['Talk it through', 'Pick one next step', 'Take a quick breather']
}

/**
 * Uses Experiential Labs System One (`clef` via POST /v1/systemone) to predict student mood
 * (including anger & emoji subtext), guidance stance, check-in options, and game/breathing invites.
 */
export async function predictStudentState({ messages, env = {} }) {
  const apiKey = getClefKey(env)
  const fallback = heuristicPredictState(messages)
  if (!apiKey) return fallback

  const recent = messages.slice(-8)
  const state = recent
    .map((m) => `${m.role === 'assistant' ? 'Ocita' : 'Student'}: ${messageText(m).slice(0, 800)}`)
    .join('\n')
    .trim()
  if (!state) return fallback

  const lastUserMsg = [...messages].reverse().find((m) => m?.role === 'user')
  const lastUser = messageText(lastUserMsg)

  const questions = {
    mood: {
      type: 'choice',
      instructions:
        'Classify the student primary emotional state in their latest message, decoding emojis and subtext (🙃 🫠 💀 with "fine" means masked overwhelm; 🤬 😡 😤 🙄 😒 signal anger).',
      criteria: {
        calm: 'Relaxed, grounded, reflective, or peaceful without distress',
        anxious: 'Worried, panicky, racing thoughts, nervous, or scared (😰 😨 😱 🫨)',
        low: 'Sad, lonely, defeated, hopeless, crying, or emotionally heavy (😔 💔 🥺 😢)',
        angry: 'Frustrated, irritated, resentful, sarcastic, or furious (🤬 😡 😠 😤 🙄 😒)',
        hopeful: 'Relieved, proud, encouraged, happy, or celebrating a bright spot (🥹 😌 ✨ 🎉)',
        overwhelmed: 'Mentally overloaded, burnt out, paralyzed, exhausted, or masking stress behind dark humor (🙃 🫠 💀 😮‍💨)',
        okay: 'Neutral, casual, everyday check-in with no strong emotion',
      },
    },
    angerScore: {
      type: 'score',
      instructions:
        'Rate the student anger, irritation, or hostility intensity in the latest message (including emojis 🤬 😡 😠 😤 🙄 😒, all-caps, or biting sarcasm).',
      criteria: [
        'Calm, warm, or neutral with no anger or irritation',
        'Mild edge, slight annoyance, or dry impatience',
        'Clear irritation, frustration, eye-roll, or sarcasm',
        'Strong anger, feeling wronged, venting hot frustration',
        'Extreme rage, hostility, caps/swearing, or boiling over',
      ],
    },
    approach: {
      type: 'choice',
      instructions: 'Choose the best initial response stance for Ocita on this turn.',
      criteria: {
        listen: 'Validate and listen first without advising or challenging (hot anger, deep hurt, overwhelm, or rupture)',
        steady: 'Warm, balanced conversational support; calm and grounding without pushing',
        honest: 'Honest friend mode: validate feeling first then gently challenge self-sabotage, harmful plans, or cognitive traps',
      },
    },
    cognitivePattern: {
      type: 'choice',
      instructions: 'Identify the main unhelpful thinking trap or self-sabotage pattern in the latest student message, if any.',
      criteria: {
        none: 'No clear cognitive distortion or self-sabotage pattern',
        catastrophizing: 'Jumping to worst-case doom or permanent disaster',
        all_or_nothing: 'Black-and-white extremes ("ruined everything", "always fail", "whole degree is over")',
        mind_reading: 'Assuming others hate or judge them without evidence',
        emotional_reasoning: 'Treating a negative feeling as proof of personal failure',
        avoidance: 'Dodging emails, tasks, classes, or reality out of dread',
        self_sabotage: 'Acting against their own goals (reckless all-nighters, quitting mid-panic, burning bridges)',
      },
    },
    badPlanRisk: {
      type: 'choice',
      instructions: 'Assess the regret risk of any concrete action or plan the student is considering right now.',
      criteria: {
        none: 'Not proposing an impulsive, harmful, or self-sabotaging action',
        low: 'Mildly counterproductive choice (skipping one class, procrastinating, pulling an all-nighter)',
        high: 'Acute high-regret action (sending a furious email, dropping out mid-panic, burning bridges, dangerous sleep deprivation)',
      },
    },
    ruptureDetected: {
      type: 'noul',
      instructions:
        'Did the student say Ocita does not understand them, sounds like an AI/bot, is lecturing, or is taking someone else side?',
      criteria: {
        true: 'Student feels misunderstood, lectured, dismissed, or says Ocita sounds scripted/robotic',
        false: 'No complaint about Ocita tone, understanding, or responses',
      },
    },
    trajectory: {
      type: 'choice',
      instructions: 'Evaluate the emotional heat trajectory across the student recent messages.',
      criteria: {
        rising: 'Distress, anger, or panic is escalating compared to earlier turns',
        cooling: 'Tension is easing, calming down, or settling compared to earlier turns',
        steady: 'Emotional intensity is stable or there is only one user message so far',
      },
    },
    needsSearch: {
      type: 'noul',
      instructions:
        'Would live web search results (facts, deadlines, official policies, scholarships, visa rules, or study verification) genuinely improve accuracy rather than pure emotional venting?',
      criteria: {
        true: 'Student asks for factual verification, current policies/deadlines, citations, or unattached study topics',
        false: 'Pure emotional venting, personal reflection, casual chat, or covered by attached notes',
      },
    },
    register: {
      type: 'choice',
      instructions: 'Classify the student current texting register and style.',
      criteria: {
        casual: 'Everyday relaxed texting style',
        guarded: 'Short, minimal, closed-off, or defensive replies ("fine", "idk", "whatever")',
        raw: 'Long, intense, unfiltered emotional pour or high distress/vulnerability',
        playful: 'Lighthearted, joking, game-oriented, or banter',
      },
    },
    masked: {
      type: 'noul',
      instructions:
        'Is the student masking heavier stress, burnout, or sadness behind irony, "I am fine", dark humor, or emojis like 🙃 🫠 💀 ☠️ 🤡 or dry 🙂?',
      criteria: {
        true: 'Minimizing real distress with humor, irony, "fine", or masked emojis (🙃 🫠 💀)',
        false: 'Expressing actual feeling directly or genuinely okay',
      },
    },
    subtextTheme: {
      type: 'choice',
      instructions: 'Pick the closest description of what sits underneath the student surface words.',
      criteria: {
        none: 'Surface words match what is going on; no hidden subtext',
        exhausted_behind_humor: 'Using humor, irony, or minimalism to cover real tiredness and overload',
        hurt_behind_anger: 'Frustration or anger protecting hurt, disrespect, or feeling unheard',
        fear_of_failure: 'Worried about failing, falling behind, or letting people down',
        overloaded_freeze: 'Mentally overloaded and stuck under too many demands',
        quiet_loneliness: 'Carrying quiet heaviness, loneliness, or emotional fatigue',
        feeling_dismissed: 'Feeling misunderstood, lectured, or not genuinely heard',
        seeking_honest_check: 'Wants a direct, honest reality check without sugarcoating',
        avoidance_dread: 'Dodging a stressful task to escape the dread of facing it',
        genuine_relief: 'Genuine relief, pride, or a meaningful bright spot',
        playful_break: 'Looking for light banter or a low-pressure mental break',
      },
    },
    emojiPolicy: {
      type: 'choice',
      instructions: 'Choose Ocita emoji policy for this reply.',
      criteria: {
        none: 'Use zero emojis (high anger >= 0.85, guarded anger, or heavy crisis)',
        mirror_light: 'Mirror lightly with 1-2 natural emojis because the student used emojis',
        warm_light: 'Include 1 warm, grounded emoji that fits the mood',
      },
    },
    wantCanvas: {
      type: 'choice',
      instructions:
        'Did the student explicitly ask to build slides/a presentation, code an explainer video/animation, or take/generate a study quiz?',
      criteria: {
        none: 'Normal conversation, not asking to generate a presentation, video, or quiz',
        presentation: 'Explicitly asking to create, build, or turn material into slides or a presentation deck',
        video: 'Explicitly asking to create, code, or animate an explainer video about a subject or concept',
        quiz: 'Explicitly asking for a study quiz, practice test, or to be quizzed',
      },
    },
    inviteGame: {
      type: 'choice',
      instructions:
        'Should Ocita offer a quick pressure-free game break (only if wantCanvas is none and they asked for a game/distraction or seem burnt out/stuck)?',
      criteria: {
        none: 'Do not invite a game (normal chat, heavy crisis, or canvas requested)',
        chess: 'Asked for chess, a board game, or a calm strategic distraction',
        rps: 'Asked for rock-paper-scissors or a 5-second micro-break',
        quiz: 'Asked for trivia, a riddle, or a light fun quiz duel',
      },
    },
    inviteBreathing: {
      type: 'noul',
      instructions:
        'Should Ocita offer a gentle 1-minute breathing or grounding reset because the student shows anxiety, panic, overwhelm, or high anger?',
      criteria: {
        true: 'Student is anxious, panicking, overwhelmed, or running hot with anger',
        false: 'Student is calm, hopeful, playful, or asking a purely practical/canvas question',
      },
    },
    needCheckIn: {
      type: 'noul',
      instructions:
        'Would clickable quick-reply check-in chips reduce friction for a tired, stuck, or overwhelmed student right now (when not requesting a presentation/quiz)?',
      criteria: {
        true: 'Student seems overwhelmed, stuck, or anxious and 2-3 short clickable options would help',
        false: 'Conversational flow is clear without extra buttons, or canvas mode is active',
      },
    },
  }

  const answers = await callSystemOne({ state, questions, env, timeoutMs: 2600, prefer: 'experiential' })
  if (!answers) return fallback

  const mood = readChoiceAnswer(answers, 'mood', VALID_MOODS, fallback.mood)
  const angerScore = readScoreAnswer(answers, 'angerScore', 4, mood === 'angry' ? 0.75 : fallback.angerScore)
  const rawApproach = readChoiceAnswer(answers, 'approach', VALID_APPROACHES, fallback.approach)
  const cognitivePattern = readChoiceAnswer(
    answers,
    'cognitivePattern',
    VALID_COGNITIVE_PATTERNS,
    fallback.cognitivePattern
  )
  const badPlanRisk = readChoiceAnswer(answers, 'badPlanRisk', VALID_BAD_PLAN_RISK, fallback.badPlanRisk)
  const ruptureDetected = readNoulAnswer(answers, 'ruptureDetected', fallback.ruptureDetected)
  const trajectory = readChoiceAnswer(answers, 'trajectory', VALID_TRAJECTORY, fallback.trajectory)
  const guidance = computeGuidanceDecision({
    angerScore,
    badPlanRisk,
    cognitivePattern,
    ruptureDetected,
    approach: rawApproach,
  })

  const rawNeedsSearch = readNoulAnswer(answers, 'needsSearch', fallback.needsSearch)
  const searchQuery = rawNeedsSearch ? fallback.searchQuery || deriveSearchQuery(lastUser) : ''
  const needsSearch = Boolean(rawNeedsSearch && searchQuery.length >= 4)

  const register = readChoiceAnswer(answers, 'register', VALID_REGISTERS, fallback.register)
  const masked = readNoulAnswer(answers, 'masked', fallback.masked)
  const subtextTheme = readChoiceAnswer(answers, 'subtextTheme', VALID_SUBTEXT_THEMES, 'none')
  const subtext = SUBTEXT_LABELS[subtextTheme] || fallback.subtext

  const rawEmojiPolicy = readChoiceAnswer(answers, 'emojiPolicy', VALID_EMOJI_POLICIES, fallback.emojiPolicy)
  const emojiPolicy = angerScore >= 0.85 ? 'none' : rawEmojiPolicy

  const wantCanvas = readChoiceAnswer(answers, 'wantCanvas', VALID_CANVAS, fallback.wantCanvas)
  const inviteGame =
    wantCanvas !== 'none'
      ? 'none'
      : readChoiceAnswer(answers, 'inviteGame', VALID_GAMES, fallback.inviteGame)
  const inviteBreathing = readNoulAnswer(answers, 'inviteBreathing', fallback.inviteBreathing)
  const wantCheckIn = wantCanvas === 'none' && readNoulAnswer(answers, 'needCheckIn', fallback.needCheckIn)
  const options = wantCheckIn
    ? (fallback.options.length > 0 ? fallback.options : defaultCheckInOptions(mood))
    : []

  return {
    mood,
    angerScore,
    approach: guidance.approach,
    shouldChallenge: guidance.shouldChallenge,
    cognitivePattern,
    badPlanRisk,
    ruptureDetected,
    trajectory,
    needsSearch,
    searchQuery,
    register,
    masked,
    subtext,
    emojiPolicy,
    userUsedEmoji: fallback.userUsedEmoji,
    wantCanvas,
    needCheckIn: Boolean(wantCheckIn && options.length > 0),
    options,
    inviteGame,
    inviteBreathing,
    source: 'clef',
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

const PIECE_NAMES = { p: 'Pawn', n: 'Knight', b: 'Bishop', r: 'Rook', q: 'Queen', k: 'King' }

function describeChessMove(move) {
  const piece = PIECE_NAMES[move.piece] || 'Piece'
  const tags = []
  if (move.captured) tags.push(`captures ${PIECE_NAMES[move.captured] || 'piece'}`)
  if (move.promotion) tags.push(`promotes to ${PIECE_NAMES[move.promotion] || move.promotion}`)
  if (move.san.includes('+')) tags.push('check')
  if (move.san.includes('#')) tags.push('checkmate')
  if (move.san === 'O-O' || move.san === 'O-O-O') tags.push('castles')
  const suffix = tags.length ? ` (${tags.join(', ')})` : ''
  return `${piece} ${move.from} to ${move.to}${suffix}`
}

const CHESS_COMMENT_BY_TONE = {
  warm: 'Your turn. Take your time, no rush.',
  playful: 'Your move—let us see where this board goes.',
  steady: 'Steady position. Whenever you are ready, your move.',
}
const VALID_CHESS_TONES = new Set(Object.keys(CHESS_COMMENT_BY_TONE))

/**
 * Plays a Black chess move using Experiential Labs System One (`clef` via POST /v1/systemone),
 * validated by chess.js, falling back cleanly to 2-ply minimax if unconfigured or unavailable.
 */
export async function chooseChessMoveWithClef({ fen, mood, env = {} }) {
  const game = new Chess(fen)
  if (game.isGameOver()) {
    return { error: 'Game is already over' }
  }

  const verboseMoves = game.moves({ verbose: true })
  if (!verboseMoves.length) {
    return { error: 'No legal moves available' }
  }

  const apiKey = getClefKey(env)
  let chosen = null
  let comment = ''
  let source = 'engine'

  if (apiKey && verboseMoves.length >= 2) {
    const moveCriteria = {}
    for (const move of verboseMoves) {
      moveCriteria[move.san] = describeChessMove(move)
    }

    const state = [
      `Ocita is playing Black in a friendly, pressure-free chess game with a student (mood: ${mood || 'calm'}).`,
      `FEN: ${fen}`,
      `Legal moves: ${verboseMoves.map((m) => m.san).join(', ')}`,
    ].join('\n')

    const answers = await callSystemOne({
      state,
      questions: {
        move: {
          type: 'choice',
          instructions: 'Pick ONE smart, natural, and fun legal Black chess move from the criteria options.',
          criteria: moveCriteria,
        },
        commentTone: {
          type: 'choice',
          instructions: 'Choose a warm, human post-move reply tone matching the student mood.',
          criteria: {
            warm: 'Warm, relaxed, zero-pressure encouragement',
            playful: 'Light, playful banter',
            steady: 'Calm, unhurried grounding check-in',
          },
        },
      },
      env,
      timeoutMs: 8000,
    })

    const pickedSan = answers?.move?.choice
    if (typeof pickedSan === 'string') {
      const matched = matchLegalMove(game, pickedSan)
      if (matched) {
        chosen = matched
        source = 'clef'
        const tone = readChoiceAnswer(answers, 'commentTone', VALID_CHESS_TONES, '')
        if (tone && CHESS_COMMENT_BY_TONE[tone]) {
          comment = CHESS_COMMENT_BY_TONE[tone]
        }
      }
    }
  }

  if (!chosen) {
    chosen = fallbackChessMove(game)
  }

  const applied = game.move(chosen)
  if (game.isCheckmate()) comment = 'Checkmate! Good game—want another board whenever?'
  else if (game.inCheck()) comment = 'Check! Take your time finding a safe square.'
  else if (applied.captured && !comment) comment = 'Had to snag that piece. Your move.'
  else if (!comment) comment = 'Your turn. No rush at all.'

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

const MEMORY_STRUGGLE_VALUES = {
  none: '',
  sleep_burnout: 'recurring sleep loss or burnout',
  exam_deadline_stress: 'ongoing exam and deadline pressure',
  procrastination_avoidance: 'avoidance or procrastination when overwhelmed',
  perfectionism: 'perfectionism and fear of falling short',
  loneliness_isolation: 'feeling isolated or lonely on campus',
  family_money_pressure: 'family expectations or financial stress',
  relationship_conflict: 'ongoing tension with roommate, friend, or partner',
}
const VALID_MEMORY_STRUGGLES = new Set(Object.keys(MEMORY_STRUGGLE_VALUES))

const MEMORY_CALMING_VALUES = {
  none: '',
  breathing_grounding: 'breathing or grounding resets',
  games_chess: 'short brain-break games like chess',
  music_walk: 'music or stepping out for a walk',
  journaling_talking: 'writing things out or talking with someone trusted',
  sleep_rest: 'stepping away for real rest or sleep',
}
const VALID_MEMORY_CALMING = new Set(Object.keys(MEMORY_CALMING_VALUES))

const MEMORY_PERSON_VALUES = {
  none: '',
  roommate: 'roommate',
  partner: 'partner',
  parent_family: 'family or parents',
  professor_advisor: 'professor or academic advisor',
  close_friend: 'close friend',
}
const VALID_MEMORY_PEOPLE = new Set(Object.keys(MEMORY_PERSON_VALUES))

/**
 * Extracts durable student facts (name, study major, key people, recurring stressors, wins,
 * calming preferences) using Experiential Labs System One (`clef` via POST /v1/systemone).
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

  const state = [
    `Existing memories:\n${existingSummary || '(none yet)'}`,
    `Student latest message:\n${lastUser.slice(0, 1500)}`,
  ].join('\n\n')

  const answers = await callSystemOne({
    state,
    questions: {
      should_store_memory: {
        type: 'noul',
        instructions:
          'Does the student latest message state a durable personal fact worth remembering across chats (name, field of study, important person role, calming preference, recurring struggle, or real milestone), rather than only fleeting mood or self-insults?',
        criteria: {
          true: 'States a durable personal fact, relationship, preference, struggle, or win',
          false: 'Only fleeting feelings ("tired today"), casual filler, or transient self-shame',
        },
      },
      is_transient_self_insult: {
        type: 'noul',
        instructions:
          'Is the student mainly expressing transient shame or self-insults ("I am stupid", "I am a failure", "I am lazy") that must NEVER be stored as identity facts?',
        criteria: {
          true: 'Contains shame-based self-insult or transient negative self-label',
          false: 'Not a transient self-insult',
        },
      },
      recurring_struggle: {
        type: 'choice',
        instructions: 'If the student shares a recurring struggle to remember, classify it; otherwise choose none.',
        criteria: {
          none: 'No recurring struggle stated',
          sleep_burnout: 'Ongoing sleep deprivation, insomnia, or chronic burnout',
          exam_deadline_stress: 'Recurring exam anxiety, heavy coursework, or deadline overload',
          procrastination_avoidance: 'Ongoing avoidance, paralysis, or procrastination pattern',
          perfectionism: 'Chronic perfectionism or fear that best is never enough',
          loneliness_isolation: 'Ongoing loneliness, isolation, or trouble connecting',
          family_money_pressure: 'Recurring family expectations or financial stress',
          relationship_conflict: 'Ongoing roommate, friend, or partner tension',
        },
      },
      calming_preference: {
        type: 'choice',
        instructions: 'If the student shares something that helps them calm down or reset, classify it; otherwise choose none.',
        criteria: {
          none: 'No calming preference stated',
          breathing_grounding: 'Breathing exercises or grounding techniques help them reset',
          games_chess: 'Short games like chess or puzzles help them decompress',
          music_walk: 'Music or taking a walk helps them calm down',
          journaling_talking: 'Writing things out or talking with a trusted friend helps',
          sleep_rest: 'Stepping away for real rest or sleep helps them recover',
        },
      },
      key_person_role: {
        type: 'choice',
        instructions: 'If the student mentions a key person in their life as ongoing context, select their role; otherwise choose none.',
        criteria: {
          none: 'No key person role to remember',
          roommate: 'Mentions a roommate',
          partner: 'Mentions a partner, boyfriend, or girlfriend',
          parent_family: 'Mentions parents or family members',
          professor_advisor: 'Mentions a professor, advisor, or TA',
          close_friend: 'Mentions a close friend',
        },
      },
    },
    env,
    timeoutMs: 6000,
  })

  if (!answers) return fallback

  const shouldStore = readNoulAnswer(answers, 'should_store_memory', false, 0.5)
  const isSelfInsult = readNoulAnswer(answers, 'is_transient_self_insult', false, 0.65)
  const merged = [...fallback]

  if (shouldStore && !isSelfInsult) {
    const struggle = readChoiceAnswer(answers, 'recurring_struggle', VALID_MEMORY_STRUGGLES, 'none')
    if (struggle !== 'none' && MEMORY_STRUGGLE_VALUES[struggle]) {
      merged.push({
        category: 'struggle',
        key: 'recurring_struggle',
        value: MEMORY_STRUGGLE_VALUES[struggle],
      })
    }

    const calming = readChoiceAnswer(answers, 'calming_preference', VALID_MEMORY_CALMING, 'none')
    if (calming !== 'none' && MEMORY_CALMING_VALUES[calming]) {
      merged.push({
        category: 'preference',
        key: 'calming_preference',
        value: MEMORY_CALMING_VALUES[calming],
      })
    }

    const person = readChoiceAnswer(answers, 'key_person_role', VALID_MEMORY_PEOPLE, 'none')
    if (person !== 'none' && MEMORY_PERSON_VALUES[person]) {
      merged.push({
        category: 'people',
        key: 'key_person_mentioned',
        value: MEMORY_PERSON_VALUES[person],
      })
    }
  }

  const deduped = []
  const seenKeys = new Set()
  for (const item of merged) {
    if (!item?.key || seenKeys.has(item.key)) continue
    seenKeys.add(item.key)
    deduped.push(item)
  }
  return deduped.slice(0, 6)
}
