import type { CanvasArtifact, ChatRequest, ChatResponse } from '@/services/api.ts'
import type { ChatAttachment } from '@/lib/files.ts'

function extractTopic(text: string): string {
  const cleaned = text
    .replace(
      /\b(make|create|build|code|generate|write|can you|please|an?|the|me|for me|programmatic|animated|interactive|explainer|video|animation|slide|slides|presentation|deck|quiz|test|mcq|step by step|clearly|on|about|explaining)\b/gi,
      ' '
    )
    .replace(/[^\w\s+-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!cleaned) return 'Study Topic'
  return cleaned
    .split(' ')
    .slice(0, 5)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

function splitSentences(text: string): string[] {
  return text
    .split(/[\n.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12)
    .slice(0, 6)
}

function buildOfflineVideo(topic: string, attachments: ChatAttachment[]): CanvasArtifact {
  const noteHint = attachments.find((a) => a.text)?.text?.slice(0, 120) || ''
  const title = `${topic} Visualized`.slice(0, 64)
  const subtitleLines = splitSentences(noteHint)
  const s1Note = subtitleLines[0] || `Define what ${topic} is trying to solve and its key parts.`
  const s2Note = subtitleLines[1] || `Trace one concrete example step by step to see the pattern.`
  const s3Note = subtitleLines[2] || `Verify edge cases and summarize why this mental model sticks.`

  return {
    id: `offline_video_${Date.now()}`,
    type: 'video',
    title,
    subject: topic,
    theme: 'midnight',
    fps: 30,
    audio: { music: 'warm-pad', sfx: true },
    scenes: [
      { id: 's1', title: 'Core Idea', duration: 6, caption: s1Note },
      { id: 's2', title: 'Step-by-Step Trace', duration: 7, caption: s2Note },
      { id: 's3', title: 'Key Takeaway', duration: 6, caption: s3Note },
    ],
    code: `const SCENES = [
  { title: "Core Idea", caption: ${JSON.stringify(s1Note)} },
  { title: "Step-by-Step Trace", caption: ${JSON.stringify(s2Note)} },
  { title: "Key Takeaway", caption: ${JSON.stringify(s3Note)} }
];
api.clear();
api.grid(64, 0.08);
const idx = api.sceneIndex;
const cur = SCENES[idx] || SCENES[0];
const enter = api.easeOut(api.sub(api.sp, 0, 0.35));
if (api.sp > 0.06 && api.sp < 0.14) api.sfx("pop", "step-" + idx);
api.title(${JSON.stringify(title)}, cur.title, enter, { kickerText: "Scene " + (idx + 1) + " of " + SCENES.length, serif: true });
api.camera({ zoom: 1 + 0.015 * api.sp }, () => {
  api.card(140, 175, 1000, 390, { alpha: 0.96, radius: 18 });
  api.timelineTrack(["Inputs & Goal", "Core Mechanism", "Mental Model"], 220, 265, 840, {
    activeIndex: idx,
    progress: api.sub(api.sp, 0.05, 0.5),
  });
  api.callout(cur.title, cur.caption, 200, 365, 880, 155, {
    accent: idx === 2 ? api.colors.green : api.colors.accent,
    progress: api.sub(api.sp, 0.15, 0.62),
  });
});`,
  }
}

function buildOfflinePresentation(topic: string, text: string, attachments: ChatAttachment[]): CanvasArtifact {
  const raw = [text, ...attachments.map((a) => a.text || '')].filter(Boolean).join('\n')
  const points = splitSentences(raw)
  const bullets =
    points.length > 0
      ? points.slice(0, 4)
      : [
          `Main concept: ${topic}`,
          'How the pieces connect together step by step',
          'One worked example to check understanding',
          'Quick recap question before moving on',
        ]

  return {
    id: `offline_slides_${Date.now()}`,
    type: 'presentation',
    title: topic,
    subtitle: 'Smart Canvas deck ready to customize',
    theme: 'midnight',
    slides: [
      {
        id: 'slide_1',
        layout: 'title',
        kicker: 'Study guide',
        title: topic,
        subtitle: 'Structured locally so you can keep working while offline',
        highlight: `Core focus: understand how ${topic} works from first principles.`,
        bullets: ['First principles', 'Worked trace', 'Recall check'],
      },
      {
        id: 'slide_2',
        layout: 'split',
        title: 'Key ideas to anchor first',
        subtitle: 'Start with the core mechanism before memorizing details.',
        highlight: 'Explain the why before the formula.',
        bullets,
      },
      {
        id: 'slide_3',
        layout: 'timeline',
        title: 'Three-step study pass',
        steps: [
          { label: 'Frame the problem', detail: `Write what ${topic} takes in and returns.` },
          { label: 'Trace one example', detail: 'Walk through each state change by hand.' },
          { label: 'Check the edge case', detail: 'Test what breaks on empty or extreme inputs.' },
        ],
        bullets: [],
      },
      {
        id: 'slide_4',
        layout: 'quote',
        title: topic,
        subtitle: 'Active recall check',
        highlight: `If you can explain ${topic} in two plain sentences without notes, you own it.`,
        bullets: ['Retry live AI anytime for a deeper deck with custom examples.'],
      },
    ],
  }
}

function buildOfflineQuiz(topic: string, text: string, attachments: ChatAttachment[]): CanvasArtifact {
  const sourceText = [text, ...attachments.map((a) => a.text || '')].filter(Boolean).join(' ')
  const clauses = splitSentences(sourceText)
  const firstClause = clauses[0] || `Review the core definition and purpose of ${topic}.`

  return {
    id: `offline_quiz_${Date.now()}`,
    type: 'quiz',
    title: `${topic} Practice`,
    topic,
    questions: [
      {
        id: 'q1',
        type: 'short',
        prompt: `Without looking at notes, summarize the core mechanism of ${topic} in one or two sentences.`,
        options: [],
        correctIndex: 0,
        acceptableAnswers: [topic.toLowerCase()],
        hint: firstClause,
        explanation: `Good check: ${firstClause}`,
      },
      {
        id: 'q2',
        type: 'mcq',
        prompt: `What is the best next step when studying ${topic} for recall?`,
        options: [
          'Work one example cleanly from memory and check where you pause',
          'Re-read the highlight color passively five times',
          'Skip edge cases and memorize only headings',
        ],
        correctIndex: 0,
        acceptableAnswers: ['Work one example cleanly from memory and check where you pause'],
        explanation: 'Active recall on a single example reveals exact gaps immediately.',
      },
    ],
  }
}

export function buildOfflineContinuation(
  request: ChatRequest,
  attachments: ChatAttachment[] = []
): ChatResponse {
  const messages = request.messages || []
  const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content || ''

  if (request.crisis || request.severe) {
    return {
      reply:
        'Thank you for reaching out. Even though my connection is offline right now, real support is available 24/7:\n\n• US & Canada: Call or text 988 (Suicide & Crisis Lifeline)\n• UK: Call 116 123 (Samaritans)\n• Anywhere else: findahelpline.com (free, confidential support in 130+ countries)\n\nIf you are in immediate danger, please call your local emergency number or reach out to someone nearby you trust.',
      thinking: 'Connection lost during high-risk turn. Surface immediate human helplines reliably without blocking.',
      mood: request.mood || undefined,
      options: [],
      inviteGame: 'none',
      inviteBreathing: false,
      artifact: null,
    }
  }

  const combined = [lastUser, ...attachments.map((a) => a.text || '')].filter(Boolean).join('\n')
  const topic = extractTopic(lastUser)

  if (/\b(video|animate|animation|explain(?:er)?\s+video|visuali[sz]e|visuali[sz]ation)\b/i.test(lastUser)) {
    const artifact = buildOfflineVideo(topic, attachments)
    return {
      reply: `The connection timed out, so I built a working starter explainer video for ${topic} offline and opened it in your Canvas. You can scrub scenes, edit the JavaScript live, or click Retry live AI once your connection is back.`,
      thinking: 'Network unreachable after retries. Generated a valid local VideoArtifact so Canvas work continues seamlessly.',
      mood: request.mood || 'calm',
      options: ['Explain step by step', 'Build a quiz on this'],
      inviteGame: 'none',
      inviteBreathing: false,
      artifact,
    }
  }

  if (/\b(slide|slides|presentation|deck|powerpoint|ppt)\b/i.test(lastUser)) {
    const artifact = buildOfflinePresentation(topic, lastUser, attachments)
    return {
      reply: `Network dropped mid-request, so I put together a starter slide deck for ${topic} in Canvas using your prompt${attachments.length ? ' and attached notes' : ''}. Keep working through the slides, and use Retry live AI when you want a deeper version.`,
      thinking: 'Network unreachable. Built local PresentationArtifact starter to keep study flow moving.',
      mood: request.mood || 'calm',
      options: ['Make a quiz too', 'Retry live AI'],
      inviteGame: 'none',
      inviteBreathing: false,
      artifact,
    }
  }

  if (/\b(quiz|mcq|test me|practice question|flashcard)\b/i.test(lastUser)) {
    const artifact = buildOfflineQuiz(topic, lastUser, attachments)
    return {
      reply: `My live connection dropped, so I started an interactive practice quiz for ${topic} locally in Canvas. You can start testing recall right away and tap Retry live AI when back online for more questions.`,
      thinking: 'Network unreachable. Built local QuizArtifact from available topic/notes.',
      mood: request.mood || 'calm',
      options: ['Make slides instead', 'Just let me vent'],
      inviteGame: 'none',
      inviteBreathing: false,
      artifact,
    }
  }

  if (/\b(exam|midterm|final|frozen|freeze|overwhelm|too much|behind|deadline|assignment|slide)\b/i.test(combined)) {
    return {
      reply:
        "My connection hiccuped just now, but we can still keep this simple right here. When work piles up like that, trying to hold the whole week at once locks everything up. Pick just one tiny piece for the next 10 minutes: one problem, one paragraph, or one quick breath first?",
      mood: request.mood || 'overwhelmed',
      options: ['Pick one 10-min step', 'Take a breathing reset'],
      inviteGame: 'none',
      inviteBreathing: true,
      artifact: null,
    }
  }

  if (/\b(sleep|insomnia|2am|3am|awake|can't switch off|cannot switch my brain off|tired)\b/i.test(combined)) {
    return {
      reply:
        "Lost the live server connection for a moment, though I am still right here locally. Late-night loops usually stay loud when your body is done for the day. Want to run a quiet 4-7-8 breathing timer or play a slow game of chess to give your mind somewhere steady to land?",
      mood: request.mood || 'anxious',
      options: ['Try breathing timer', 'Play Chess'],
      inviteGame: 'chess',
      inviteBreathing: true,
      artifact: null,
    }
  }

  if (/\b(angry|furious|pissed|mad|annoyed|unfair|hate)\b/i.test(combined)) {
    return {
      reply:
        "The network dropped right as you sent that, so I am answering offline for now. That sounds genuinely frustrating. If you want to type out what happened without filtering yourself, go ahead, or hit Retry live AI once signal steadies.",
      mood: request.mood || 'angry',
      options: ['Let me vent more', 'Take a breathing reset'],
      inviteGame: 'none',
      inviteBreathing: true,
      artifact: null,
    }
  }

  return {
    reply:
      "The connection dropped just now, so I switched to offline continuity mode instead of stopping your chat. You can keep writing notes, use the Canvas tools, or run a breathing or chess reset right here, and tap Retry live AI whenever your signal is back.",
    mood: request.mood || 'okay',
    options: ['Build a study quiz', 'Open breathing reset'],
    inviteGame: 'none',
    inviteBreathing: true,
    artifact: null,
  }
}
