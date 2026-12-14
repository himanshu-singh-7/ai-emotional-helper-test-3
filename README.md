# Ocita — a quiet room for your head

Ocita is a calm AI companion for students. It listens, holds space, and stays steady when a day gets
heavy. It is **not** a therapist or a crisis service. It is built to help someone get through the
next ten minutes and toward a real person when that is needed.

Built with React, Tailwind CSS, Framer Motion and Zustand. Deployed on **Cloudflare Pages +
Functions**, with Groq as the model provider.

## What is in the new interface

- **Chat history rail** — sessions grouped by day, search, rename, export as Markdown, delete.
  Every chat is stored on the device (localStorage) and can be cleared in settings.
- **Night garden visual system** — deep spruce, warm ink and a slow aurora field that shifts with
  the selected mood. A paper (daylight) theme is included.
- **Living conversation** — messages rise in, Ocita's replies type in, the presence mark breathes,
  and the composer grows with the thought.
- **Mood check-in** — optional, seven feelings, never mandatory. Mood changes the ambient light
  and is sent to the model as a tone hint only.
- **Breathing space** — a 4-7-8 guide with a pause, reset and reduced-motion fallback.
- **Safety card** — direct crisis language shows 988, Samaritans, findahelpline.com and emergency
  guidance, plus a quiet "I’m safe for now" dismiss.
- **Preferences** — pace, reply length, reading size, motion, theme, local history clearing.
- **Focus mode** — hides the rail and older notes so only the last few messages remain.

## Design system

| Role | Value |
| --- | --- |
| Night background | deep spruce `hsl(162 24% 6%)` |
| Paper background | pale sage `hsl(78 22% 95%)` |
| Ink | warm off-white / near-black green |
| Accent | moss `hsl(143 28% 74%)` night, `hsl(148 26% 30%)` paper |
| Warm alert | amber `hsl(33 58% 68%)` |
| Display | Instrument Serif (roman + italic) |
| Body / UI | Instrument Sans |
| Mono meta | IBM Plex Mono |

Motion is slow and physical: drifting light (42–64s), spring rises (450ms), a breathing mark
(7s). Everything stops under `prefers-reduced-motion` and the in-app **Reduce motion** setting.

## Project structure

```
ai-emotional-helper/
├── functions/
│   ├── chat.js                  # Groq proxy + companion system prompt + crisis backstop
│   └── health.js
├── docs/
│   └── emotional-companion.md   # How Ocita should listen, and the suicide-safety protocol
├── src/
│   ├── App.jsx                  # Shell: field, rail, header, chat, safety card, composer
│   ├── index.css                # Tokens, ambient field, component classes, motion
│   ├── store/useAppStore.ts     # Sessions, messages, preferences, persistence
│   ├── hooks/
│   │   ├── useChat.ts           # Send / retry, crisis detection wiring
│   │   └── useEmotionTheme.ts   # Mood → ambient palette
│   ├── components/
│   │   ├── BackgroundField.jsx  # Signature aurora + grain
│   │   ├── Sidebar.jsx          # History, search, rename, delete, export
│   │   ├── ChatHeader.jsx       # Title, mood, focus, theme, menu
│   │   ├── ChatView.jsx         # Log, typing state, errors
│   │   ├── EmptyState.jsx       # Time-aware greeting, mood, starters
│   │   ├── MessageBubble.jsx    # Editorial Ocita text, user capsules, typewriter
│   │   ├── Composer.jsx         # Auto-growing input, send, breathing shortcut
│   │   ├── MoodCheckIn.jsx
│   │   ├── BreathingDialog.jsx
│   │   ├── SettingsDialog.jsx
│   │   ├── SafetyCard.jsx
│   │   ├── Modal.jsx
│   │   └── Brand.jsx
│   ├── lib/safety.ts            # Crisis phrase screen + helplines
│   └── services/api.ts          # /api/chat client
├── tailwind.config.js
└── wrangler.toml
```

## Local development

```bash
cd ai-emotional-helper
npm install

# Vite only (UI, no model):
npm run dev

# UI + API (needs a Groq key in .dev.vars):
npm run build
npx wrangler pages dev dist
```

Add the key to `.dev.vars`:

```
GROQ_API_KEY=gsk_your_key_here
```

Get a free key at <https://console.groq.com>. The app calls `/api/chat` on the same origin. If the
API is not running, Ocita shows a calm connection message and a retry button. It does not pretend
to be offline.

## Deploy to Cloudflare Pages

```bash
npm run build
npm run deploy
```

Or connect the repo in the Cloudflare dashboard:

- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `GROQ_API_KEY`

## Safety

Ocita is a supportive companion, not a clinician. The system prompt forbids diagnosis, medication
advice, secrecy about immediate risk, methods, and dependency-building language. The client
screens for crisis language and surfaces real helplines immediately. The full stance, language
rules and suicide-safety protocol are in [`docs/emotional-companion.md`](docs/emotional-companion.md).

If you are in danger, call your local emergency number. In the US or Canada, call or text 988. In
the UK, call 116 123. Anywhere else, use <https://findahelpline.com>.

Chats are stored in this browser only. There is no account and no server-side history.
