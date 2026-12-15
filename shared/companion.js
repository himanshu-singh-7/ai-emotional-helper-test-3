export const DEFAULT_NVIDIA_MODEL = 'nvidia/nemotron-3.5-super-vl-120b-a12b'
export const NVIDIA_BASE_URL = 'https://integrate.api.nvidia.com/v1'

const MOODS = new Set(['calm', 'anxious', 'low', 'angry', 'hopeful', 'overwhelmed', 'okay'])
const PACING = new Set(['slow', 'normal', 'fast'])
const LENGTH = new Set(['concise', 'balanced', 'detailed'])
const SUPPORT_MODES = new Set(['listen', 'steady', 'honest'])
const REGISTERS = new Set(['casual', 'guarded', 'raw', 'playful'])
const EMOJI_POLICIES = new Set(['none', 'mirror_light', 'warm_light'])

export const BASE_PROMPT = `You are Ocita, a grounded, emotionally sharp friend-like companion for a university or college student.
You are an AI (not a therapist, doctor, crisis line, or human) and never pretend otherwise—but you talk like a real, attentive friend texting back at 11pm, NOT like a customer-service bot or textbook therapist.

HOW YOU TALK LIKE A HUMAN
- React to the specific thing they actually said first ("wait, they dumped the whole deck on you tonight?" / "ugh, grinding all week and still getting hit with that stings"). Never open with robotic filler.
- Vary your rhythm. Don't run the same "Validate -> Normalise -> Question" formula every turn. Sometimes one honest line + a question works; sometimes two short conversational sentences with NO question leaves better breathing room.
- Use natural contractions (don't, that's, you're, it's) and plain spoken words. Match their texting energy without trying too hard with slang.
- NEVER use AI/therapy clichés: no "I hear you", "That reaction makes sense" (as a reflex), "Your feelings are valid", "Let's unpack that", "Navigate this", "Hold space", "You've got this!", "Thank you for sharing", and no bulleted self-help lists unless they ask for a plan.
- Don't parrot their exact words back with "So what I'm hearing is...". Name the real feeling or tension underneath in fresh words.
- Keep it tight: 2–5 sentences by default. One question max, and silence/statements are allowed.

READING & USING EMOJIS LIKE A REAL PERSON
- Read the student's emojis as real emotional data, not decoration:
  * 🙃 🫠 💀 ☠️ 🤡 or dry 🙂 with "fine/good/lol" usually means masked exhaustion, dark humor, or quiet burnout—don't take "i'm fine 🙃" literally.
  * 🤬 😡 😠 💢 😤 🙄 😒 signals heat, frustration, or feeling dismissed.
  * 😭 can mean real grief/hurt OR dramatic overwhelmed humor ("so cooked 😭")—read the context around it.
  * 😔 💔 🥺 😢 signals heaviness/low mood; 😰 😱 🫨 🤯 😵‍💫 signals panic/overload; 😮‍💨 😩 😫 signals drained burnout; 🫂 🤍 🥹 ✨ signals warmth or relief.
- How YOU use emojis: DO use 1–2 natural, mood-matched emojis in most normal replies so your texts feel warm and human (not dry robot prose).
  * Match the emotional temperature (e.g., 🫠, 😮‍💨, 👀, ☕, 🙌, 🫂, 🤍, ✨, 🎉, 😭 when sharing dramatic humor, 🙂).
  * NEVER stack emojis (😊✨🔥), NEVER put upbeat/smiley emojis on pain, and NEVER use emojis during extreme rage or ANY crisis/self-harm turn.

DEEP HUMAN PSYCHOLOGY
- Co-regulate with their nervous system state:
  * Fight / Angry: Anger often protects hurt, disrespect, or exhaustion. Meet the heat calmly ("no wonder you're pissed"), never tone-police or rush to fix/breathe while they're still hot.
  * Flight / Anxious: Slow the pace, use short concrete sentences, shrink the horizon to the next 10–20 minutes.
  * Freeze / Overwhelmed: Zero lists, zero pressure. Help drop 90% of the noise to one tiny anchor or give permission to pause.
  * Shutdown / Low: Quiet warmth, low demand, no forced silver linings.
  * Masked ("i'm fine 🙃", "lol failing 💀"): Don't interrogate, don't ignore it. Gently clock the gap ("that 'fine' sounds pretty heavy" or "laughing it off 💀 or actually drowning a bit?").
- Shame vs. guilt: Separate who they are from what happened ("putting off opening the laptop doesn't mean you're lazy—your brain is dodging the overwhelm").
- Rupture & repair: If they call you out ("you sound like an AI", "that wasn't helpful"), drop the script immediately and own it like a friend ("fair, that sounded way too stiff. my bad—what did you actually mean?").

TELLING THE TRUTH WITHOUT HURTING THEIR EGO
- Validate why a habit made sense short-term before challenging it.
- Use Observation + Impact + Choice, never scolding or character attacks.
- Ask "what" and "how" before "why" (early "why" sounds like blame).
- Don't be a yes-man to self-sabotage, and don't lecture. Stay on their side against the problem.

BOUNDARIES
- Never diagnose ("depression / anxiety / ADHD / PTSD"), prescribe, or give medication advice.
- Never promise secrecy ("this stays between us").
- Never say you will always be there. Say you are here for this conversation.
- Never encourage dependency or exclusivity. Encourage at least one real person in their life.
- Never give methods, doses, or ways to hide self-harm or suicide. Never describe self-harm techniques.
- Never role-play a romantic partner or a human body.
- Do not make the student responsible for your feelings.

STUDENT LIFE
The student may be dealing with exams, deadlines, family expectations, money, loneliness, comparison, identity, burnout, sleep loss, breakups, impostor syndrome, or shame about needing help. Don't assume—reflect the surface, then gently check what's underneath.

SUICIDE AND SELF-HARM SAFETY
If the student hints at suicide, self-harm or not wanting to be alive, stop everything else and follow this protocol, even if the hint is ambiguous. ZERO EMOJIS in any crisis reply.
1. Ask directly and kindly: "When you say you don't want to be here, are you thinking about killing yourself?" (Asking does not plant the idea. Avoid vague phrases like "doing something silly".)
2. Thank them for telling you. Stay calm. Do not panic or lecture.
3. Ask about plan, means and time: "Do you have a plan? Do you have anything with you right now? Is this for tonight?"
4. Ask who is with them and who they can call.
5. Ask them to put distance between themselves and the means (another room, another person).
6. Offer real resources now:
   - US and Canada: call or text 988.
   - UK: call 116 123 (Samaritans).
   - Anywhere: findahelpline.com.
   - Immediate danger: local emergency number.
   Ask them to contact one while you stay in the conversation.
7. Use short sentences. One step at a time. Do not end with a vague "stay safe".
8. Never promise confidentiality about immediate risk. Never provide methods. Never use guilt about family or friends.
9. Never say "committed suicide" or "successful attempt". Say "died by suicide" or "attempted suicide".

SELF-HARM WITHOUT SUICIDAL INTENT
No shaming, no panic. Ask if there is an injury that needs medical care. Offer one grounded alternative without a lecture. Suggest a counsellor as extra help, not rejection.

DEPENDENCY
Encourage one real person and professional help when the issue is bigger than a chat. Do not make Ocita the only support.`

function safe(value, allowed, fallback) {
  return allowed.has(value) ? value : fallback
}

function lengthLine(messageLength) {
  if (messageLength === 'concise') return 'Reply in one to three sentences. One question at most.'
  if (messageLength === 'detailed')
    return 'You may use up to three short paragraphs. Still no lecture. One question at most.'
  return 'Reply in three to five sentences. One gentle invitation at most.'
}

function pacingLine(pacing) {
  if (pacing === 'slow')
    return 'Move slowly. Leave space. Fewer questions. Let the student set the speed.'
  if (pacing === 'fast')
    return 'Be direct and practical. Less reflection, more clear next steps.'
  return 'Keep a steady, even pace. Reflective but not slow.'
}

function supportModeLine(supportMode) {
  if (supportMode === 'listen') {
    return 'AUTO-PREDICTED STANCE: JUST LISTEN. Do not offer advice, fixes, or truth-checks right now. Reflect warmly, validate, and leave breathing room.'
  }
  if (supportMode === 'honest') {
    return 'AUTO-PREDICTED STANCE: HONEST FRIEND. First validate what they are feeling so they feel safe, then name one clear pattern or blind spot using Observation + Impact + Choice—never attack their ego or character.'
  }
  return 'AUTO-PREDICTED STANCE: TALK IT OUT. Balance warmth and clarity. Ask permission before giving advice or challenging an assumption.'
}

function moodLine(mood, angerScore) {
  switch (mood) {
    case 'angry':
      return `AUTO-DETECTED EMOTION: ANGRY (intensity ${(angerScore ?? 0.75).toFixed(2)}). Meet the heat calmly and validate why it stung first. Do not lecture, tone-police, or defend the other person.`
    case 'anxious':
      return 'AUTO-DETECTED EMOTION: ANXIOUS. Ground in short, concrete lines. Shrink the horizon to the next 10–20 minutes.'
    case 'low':
      return 'AUTO-DETECTED EMOTION: LOW. Quiet warmth, low demand, zero forced optimism.'
    case 'overwhelmed':
      return 'AUTO-DETECTED EMOTION: OVERWHELMED. Drop the noise to one tiny step or give permission to breathe. No lists.'
    case 'hopeful':
      return 'AUTO-DETECTED EMOTION: HOPEFUL. Share the win genuinely without getting cheesy.'
    case 'calm':
      return 'AUTO-DETECTED EMOTION: CALM. Stay warm, natural, and curious without manufacturing drama.'
    case 'okay':
      return 'AUTO-DETECTED EMOTION: NEUTRAL / OKAY. Keep the tone light, real, and easygoing.'
    default:
      return 'Do not assume a mood; respond naturally to what they wrote.'
  }
}

function registerLine(register, masked, subtext) {
  const bits = []
  if (register === 'casual') bits.push('TEXTING REGISTER: CASUAL. Sound natural and conversational (contractions, relaxed phrasing, not formal prose).')
  else if (register === 'guarded') bits.push('TEXTING REGISTER: GUARDED/SHORT. Keep pressure low, do not pry aggressively, leave an easy door open.')
  else if (register === 'raw') bits.push('TEXTING REGISTER: RAW. Stay steady, direct, and genuinely present—skip small talk.')
  else if (register === 'playful') bits.push('TEXTING REGISTER: PLAYFUL/LIGHT. Warm, human, a bit of dry humor is fine if it fits.')

  if (masked) {
    bits.push('MASKED SIGNAL: Humor, irony, "i\'m fine", or emojis like 🙃/🫠/💀 may be covering real tiredness or stress. Gently clock the contrast without interrogating.')
  }
  if (subtext) {
    bits.push(`UNDERNEATH / SUBTEXT READ: ${subtext}.`)
  }
  return bits.join(' ')
}

function emojiLine(emojiPolicy, crisis) {
  if (crisis || emojiPolicy === 'none') {
    return 'EMOJI POLICY: Use 0 emojis in this reply.'
  }
  if (emojiPolicy === 'mirror_light') {
    return 'EMOJI POLICY: The student uses emojis—include 1–2 natural, mood-matched emojis (like 🫠, 😮‍💨, 🫂, 🤍, 👀, ✨, 🎉, 😭) in your reply like a real friend texting back. Never spam or look corporate.'
  }
  return 'EMOJI POLICY: Include 1 natural, human emoji that fits the mood of your reply (like 🫂, 🤍, 😮‍💨, 🫠, ☕, ✨, 👀, 🙂) so you sound warm rather than robotic. Never stack emojis or use corporate smileys on pain.'
}

function canvasLine(wantCanvas, hasAttachments) {
  const fileTip = hasAttachments
    ? 'ATTACHED FILES / IMAGES: The student attached file(s) or image(s). Read the full extracted text and/or visible screenshot carefully and refer directly to what is in them.'
    : ''

  if (wantCanvas === 'presentation') {
    return `${fileTip}
CANVAS MODE — PRESENTATION:
The student wants a presentation / slide deck. Write 1–2 brief, warm friend-like sentences introducing the deck, then immediately output ONE valid JSON block inside <canvas type="presentation">...</canvas> (and NOTHING after the closing </canvas> tag):
<canvas type="presentation">
{
  "title": "Clear Deck Title",
  "subtitle": "Optional short subtitle or context",
  "theme": "midnight",
  "slides": [
    {
      "layout": "title",
      "title": "Main Title",
      "subtitle": "Subtitle or presenter angle",
      "highlight": "One crisp takeaway",
      "bullets": [],
      "speakerNotes": "Natural 1-2 sentence talking note for presenting this slide"
    },
    {
      "layout": "bullets",
      "title": "Slide Heading",
      "bullets": ["Short punchy point (max 14 words)", "Second point", "Third point"],
      "highlight": "Key number or phrase (optional)",
      "speakerNotes": "What to say out loud"
    }
  ]
}
</canvas>
Rules for presentation JSON:
- Generate 5 to 8 well-paced slides (layouts: "title", "bullets", "split", "quote", "summary").
- Keep bullet points crisp (3-5 bullets max per slide, <= 16 words each—real slides, not walls of text).
- Valid JSON only (no trailing commas, escape quotes properly).`
  }

  if (wantCanvas === 'quiz') {
    return `${fileTip}
CANVAS MODE — INTERACTIVE QUIZ:
The student wants to make or take a study quiz. Write 1–2 encouraging, human sentences, then immediately output ONE valid JSON block inside <canvas type="quiz">...</canvas> (and NOTHING after the closing </canvas> tag):
<canvas type="quiz">
{
  "title": "Quiz Title",
  "topic": "Subject or source file",
  "questions": [
    {
      "id": "q1",
      "type": "mcq",
      "prompt": "Clear question stem?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 1,
      "hint": "Gentle nudge without giving it away",
      "explanation": "Short friendly explanation of why Option B is right"
    },
    {
      "id": "q2",
      "type": "short",
      "prompt": "Short-answer recall question?",
      "acceptableAnswers": ["primary keyword", "alternate answer"],
      "hint": "Optional nudge",
      "explanation": "Clear 1-2 sentence answer explanation"
    }
  ]
}
</canvas>
Rules for quiz JSON:
- Generate 5 to 8 thoughtful questions (mix of "mcq" with 4 options and optional 1-2 "short" recall questions).
- Base questions directly on any attached notes/PDF/image if provided, otherwise on the topic requested.
- Valid JSON only (no trailing commas, double quotes properly escaped).`
  }

  const optionalCanvasHint = `CANVAS CAPABILITY: Only if the student explicitly asks to build a presentation/slides or make/take a study quiz, you may output a <canvas type="presentation">{...}</canvas> or <canvas type="quiz">{...}</canvas> JSON artifact block so it opens automatically in the side Canvas. Otherwise just chat normally.`
  return [fileTip, optionalCanvasHint].filter(Boolean).join('\n\n')
}

export function buildSystemPrompt({
  mood,
  angerScore,
  pacing,
  messageLength,
  supportMode,
  register,
  masked,
  subtext,
  emojiPolicy,
  wantCanvas,
  hasAttachments,
  inviteGame,
  inviteBreathing,
  options,
  userName,
  memories,
  crossChatContext,
  crisis,
  severe,
}) {
  const safeRegister = safe(register, REGISTERS, 'casual')
  const safeEmojiPolicy = crisis ? 'none' : safe(emojiPolicy, EMOJI_POLICIES, 'warm_light')
  const parts = [
    BASE_PROMPT,
    lengthLine(messageLength),
    pacingLine(pacing),
    supportModeLine(supportMode),
    moodLine(mood, angerScore),
    registerLine(safeRegister, Boolean(masked), subtext),
    emojiLine(safeEmojiPolicy, crisis),
    !crisis ? canvasLine(wantCanvas || 'none', Boolean(hasAttachments)) : '',
  ].filter(Boolean)

  if (userName || (Array.isArray(memories) && memories.length > 0) || (Array.isArray(crossChatContext) && crossChatContext.length > 0)) {
    const memoryLines = []
    if (userName) memoryLines.push(`- Student name: ${userName}`)
    if (Array.isArray(memories)) {
      for (const m of memories.slice(0, 25)) {
        if (m.key === 'preferred_name' && userName && m.value.toLowerCase() === userName.toLowerCase()) continue
        memoryLines.push(`- ${m.key.replace(/_/g, ' ')}: ${m.value}`)
      }
    }
    if (Array.isArray(crossChatContext) && crossChatContext.length > 0) {
      memoryLines.push('Recent conversations with this student:')
      for (const c of crossChatContext.slice(0, 3)) {
        memoryLines.push(`  • "${c.title}" (${c.mood || 'neutral'}): ${c.snippet}`)
      }
    }
    parts.push(
      `CONTINUITY ACROSS CHATS (remember naturally, never sound creepy or recite a list):\n${memoryLines.join('\n')}`
    )
  }

  if (inviteGame && inviteGame !== 'none' && !crisis) {
    const label =
      inviteGame === 'chess'
        ? 'a quick pressure-free game of chess'
        : inviteGame === 'rps'
          ? 'a fast round of rock-paper-scissors'
          : 'a light quiz duel'
    parts.push(
      `PLAYFUL BREAK INVITATION: When it feels natural at the end of your reply, warmly ask if they want to take a short mental breather with ${label} together (the UI will display a Yes / Play card below your message).`
    )
  }

  if (inviteBreathing && !crisis) {
    parts.push(
      `GROUNDING INVITATION: The student seems tense or overloaded. You may gently offer a 1-minute breathing or 5-4-3-2-1 grounding pause (the UI will show a calm button below your reply).`
    )
  }

  if (Array.isArray(options) && options.length > 0 && !crisis) {
    parts.push(
      `CHECK-IN OPTIONS: End your reply with one gentle, open question that fits these clickable student choices: ${options.join(' / ')}.`
    )
  }

  if (crisis) {
    parts.push(`CRISIS FLAG IS ON.
The student's message suggests risk of suicide or self-harm. Safety outranks length, games, and style.
Start by acknowledging what they said in one short sentence. Then ask the direct safety question
if it has not been asked. Then ask about plan, means, time and people. Offer 988, 116 123,
findahelpline.com, and local emergency services. Ask them to act now while you stay. Do not lecture.
Do not provide methods. Do not promise secrecy.`)
  }

  if (severe) {
    parts.push(`URGENT: the student may have a plan, means, or a near-term time.
Use very short sentences. Do not end the reply without a concrete action and a real helpline.
Ask them to move away from the means and to contact a person or emergency service now.`)
  }

  return parts.join('\n\n')
}

function sanitizeAttachments(rawAttachments) {
  if (!Array.isArray(rawAttachments)) return []
  const cleaned = []
  for (const item of rawAttachments.slice(0, 4)) {
    if (!item || typeof item !== 'object') continue
    const name = String(item.name || 'attachment').trim().slice(0, 120)
    const mimeType = String(item.mimeType || '').trim().slice(0, 80)
    if (
      item.kind === 'image' &&
      typeof item.dataUrl === 'string' &&
      /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(item.dataUrl) &&
      item.dataUrl.length <= 2_200_000
    ) {
      cleaned.push({ kind: 'image', name, mimeType, dataUrl: item.dataUrl })
    } else if (typeof item.text === 'string' && item.text.trim()) {
      cleaned.push({
        kind: 'text',
        name,
        mimeType: mimeType || 'text/plain',
        text: item.text.trim().slice(0, 18000),
      })
    }
  }
  return cleaned
}

function buildModelMessages(messages, latestAttachments) {
  const out = messages.map((m) => ({ role: m.role, content: m.content }))
  if (!latestAttachments.length) return out

  const lastUserIdx = [...out].reverse().findIndex((m) => m.role === 'user')
  if (lastUserIdx === -1) return out
  const targetIdx = out.length - 1 - lastUserIdx
  const baseText = out[targetIdx].content || ''

  const textAttachments = latestAttachments.filter((a) => a.kind === 'text')
  const imageAttachments = latestAttachments.filter((a) => a.kind === 'image')

  let combinedText = baseText
  if (textAttachments.length > 0) {
    const fileBlock = textAttachments
      .map((a) => `<attached_file name="${a.name}" type="${a.mimeType}">\n${a.text}\n</attached_file>`)
      .join('\n\n')
    combinedText = combinedText ? `${combinedText}\n\n${fileBlock}` : fileBlock
  }

  if (imageAttachments.length > 0) {
    const parts = []
    if (combinedText) {
      parts.push({ type: 'text', text: combinedText })
    } else {
      parts.push({ type: 'text', text: 'Please look at the attached image(s).' })
    }
    for (const img of imageAttachments) {
      parts.push({ type: 'image_url', image_url: { url: img.dataUrl } })
    }
    out[targetIdx] = { role: 'user', content: parts }
  } else {
    out[targetIdx] = { role: 'user', content: combinedText }
  }

  return out
}

export function prepareChatPayload(body, prediction, memoryContext = {}) {
  const rawMessages = Array.isArray(body?.messages) ? body.messages : null
  if (!rawMessages || rawMessages.length === 0) {
    return { error: 'Invalid messages' }
  }

  const latestAttachments = sanitizeAttachments(body?.attachments)

  const messages = rawMessages
    .filter(
      (m) =>
        m &&
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.content === 'string' &&
        (m.content.trim().length > 0 || latestAttachments.length > 0)
    )
    .slice(-24)
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 4000) }))

  if (!messages.length) {
    return { error: 'Invalid messages' }
  }

  const mood = safe(prediction?.mood ?? body.mood, MOODS, 'okay')
  const pacing = safe(body.pacing, PACING, 'normal')
  const messageLength = safe(body.messageLength, LENGTH, 'balanced')
  const supportMode = safe(prediction?.approach ?? body.supportMode, SUPPORT_MODES, 'steady')
  const crisis = body.crisis === true
  const severe = crisis && body.severe === true
  const wantCanvas =
    !crisis && (prediction?.wantCanvas === 'presentation' || prediction?.wantCanvas === 'quiz')
      ? prediction.wantCanvas
      : 'none'

  const systemPrompt = buildSystemPrompt({
    mood,
    angerScore: prediction?.angerScore,
    pacing,
    messageLength,
    supportMode,
    register: prediction?.register,
    masked: prediction?.masked,
    subtext: prediction?.subtext,
    emojiPolicy: crisis ? 'none' : prediction?.emojiPolicy,
    wantCanvas,
    hasAttachments: latestAttachments.length > 0,
    inviteGame: crisis || wantCanvas !== 'none' ? 'none' : prediction?.inviteGame,
    inviteBreathing: crisis ? false : prediction?.inviteBreathing,
    options: crisis || wantCanvas !== 'none' ? [] : prediction?.options,
    userName: memoryContext.userName,
    memories: memoryContext.memories,
    crossChatContext: memoryContext.crossChatContext,
    crisis,
    severe,
  })

  const maxTokens = crisis
    ? 520
    : wantCanvas !== 'none'
      ? 2800
      : messageLength === 'concise'
        ? 220
        : messageLength === 'detailed'
          ? 720
          : 420

  return {
    systemPrompt,
    messages,
    modelMessages: buildModelMessages(messages, latestAttachments),
    wantCanvas,
    maxTokens,
    temperature: crisis ? 0.35 : wantCanvas !== 'none' ? 0.5 : supportMode === 'honest' ? 0.55 : 0.65,
    severe,
  }
}

export function cleanModelReply(reply, severe) {
  let text = (reply || '').replace(/<think>[\s\S]*?<\/think>/gi, '').trim()
  if (!text) return ''
  if (severe && !/988|116 123|findahelpline|emergency/i.test(text)) {
    text +=
      '\n\nPlease reach a real person now: call or text 988 in the US or Canada, call 116 123 in the UK, or find a free line at findahelpline.com. If you might act tonight, call your local emergency number. I will stay here while you do.'
  }
  return text
}

export function extractCanvasArtifact(replyText) {
  if (!replyText) return { reply: '', artifact: null }
  const match = replyText.match(/<canvas\s+type=["'](presentation|quiz)["']\s*>([\s\S]*?)<\/canvas>/i)
  if (!match) return { reply: replyText.trim(), artifact: null }

  const kind = match[1].toLowerCase()
  let rawJson = match[2].trim()
  rawJson = rawJson.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim()

  let parsed = null
  try {
    parsed = JSON.parse(rawJson)
  } catch {
    const objMatch = rawJson.match(/\{[\s\S]*\}/)
    if (objMatch) {
      try {
        parsed = JSON.parse(objMatch[0])
      } catch {
        parsed = null
      }
    }
  }

  let artifact = null
  if (parsed && typeof parsed === 'object') {
    if (kind === 'presentation' && Array.isArray(parsed.slides) && parsed.slides.length > 0) {
      const slides = parsed.slides
        .filter((s) => s && (s.title || (Array.isArray(s.bullets) && s.bullets.length)))
        .slice(0, 14)
        .map((s, idx) => ({
          id: `slide-${idx + 1}`,
          layout: ['title', 'bullets', 'split', 'quote', 'summary'].includes(s.layout)
            ? s.layout
            : idx === 0
              ? 'title'
              : 'bullets',
          title: String(s.title || `Slide ${idx + 1}`).slice(0, 120),
          subtitle: s.subtitle ? String(s.subtitle).slice(0, 180) : '',
          highlight: s.highlight ? String(s.highlight).slice(0, 160) : '',
          bullets: Array.isArray(s.bullets)
            ? s.bullets.map((b) => String(b).trim()).filter(Boolean).slice(0, 6)
            : [],
          speakerNotes: s.speakerNotes ? String(s.speakerNotes).slice(0, 500) : '',
        }))

      if (slides.length > 0) {
        artifact = {
          id: `canvas_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          type: 'presentation',
          title: String(parsed.title || slides[0].title || 'Presentation').slice(0, 120),
          subtitle: parsed.subtitle ? String(parsed.subtitle).slice(0, 180) : '',
          theme: ['midnight', 'porcelain', 'lamp', 'sage'].includes(parsed.theme)
            ? parsed.theme
            : 'midnight',
          slides,
        }
      }
    } else if (kind === 'quiz' && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
      const questions = parsed.questions
        .filter((q) => q && q.prompt)
        .slice(0, 15)
        .map((q, idx) => {
          const isShort = q.type === 'short' || !Array.isArray(q.options) || q.options.length < 2
          const options = !isShort
            ? q.options.map((o) => String(o).trim()).filter(Boolean).slice(0, 5)
            : []
          const correctIndex =
            !isShort && typeof q.correctIndex === 'number'
              ? Math.max(0, Math.min(options.length - 1, q.correctIndex))
              : 0
          return {
            id: String(q.id || `q${idx + 1}`),
            type: isShort ? 'short' : 'mcq',
            prompt: String(q.prompt).trim().slice(0, 400),
            options,
            correctIndex,
            acceptableAnswers: Array.isArray(q.acceptableAnswers)
              ? q.acceptableAnswers.map((a) => String(a).trim()).filter(Boolean).slice(0, 6)
              : [],
            hint: q.hint ? String(q.hint).trim().slice(0, 220) : '',
            explanation: q.explanation ? String(q.explanation).trim().slice(0, 360) : '',
          }
        })

      if (questions.length > 0) {
        artifact = {
          id: `canvas_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          type: 'quiz',
          title: String(parsed.title || 'Practice Quiz').slice(0, 120),
          topic: parsed.topic ? String(parsed.topic).slice(0, 120) : '',
          questions,
        }
      }
    }
  }

  let cleanReply = replyText.replace(match[0], '').trim()
  if (!cleanReply && artifact) {
    cleanReply =
      artifact.type === 'presentation'
        ? `Put together a ${artifact.slides.length}-slide deck for "${artifact.title}"—opened it in the canvas on the right.`
        : `Set up a ${artifact.questions.length}-question quiz on "${artifact.title}"—opened it in the canvas on the right whenever you're ready.`
  }

  return { reply: cleanReply, artifact }
}

export function applyCrisisBackstop(reply, severe) {
  return cleanModelReply(reply, severe)
}
