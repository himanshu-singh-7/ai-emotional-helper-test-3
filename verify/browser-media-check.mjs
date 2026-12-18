import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import {
  enrichCanvasWithBrowserMedia,
  extractCanvasArtifact,
  prepareChatPayload,
} from '../shared/companion.js'
import { DEFAULT_PLUGIN_PREFS, resolvePluginPrefs } from '../shared/plugins.js'
import { isSafePublicUrl } from '../shared/search.js'
import { chooseBrowserActionWithDecisions, deriveVisualImageQueries, runBrowserReaderAgent } from '../shared/browserAgent.js'
import { heuristicPredictState, callSystemOne } from '../shared/clef.js'
import { balanceTrailingDelimiters, lintVideoArtifact } from '../shared/videoLinter.js'
import {
  buildSceneTimeline,
  compileVideoRenderer,
  renderVideoFrame,
  resolveSceneAtTime,
} from '../src/lib/videoRuntimeCore.js'

const require = createRequire(import.meta.url)
const { chromium } = require('/tmp/pw-tools/node_modules/playwright')

// 1. Instruction .md guides exist & document key concepts
for (const file of [
  'shared/instructions/video-studio.md',
  'shared/instructions/presentation-studio.md',
  'shared/instructions/browser-reader-agent.md',
]) {
  const full = path.resolve(process.cwd(), file)
  assert.ok(fs.existsSync(full), `Missing instruction guide: ${file}`)
  const text = fs.readFileSync(full, 'utf8')
  assert.ok(text.length > 500, `Instruction guide too short: ${file}`)
}

// 2. Plugin default & SSRF guard
assert.equal(DEFAULT_PLUGIN_PREFS.browser, true)
assert.equal(resolvePluginPrefs({}).browser, true)
assert.equal(resolvePluginPrefs({ browser: false }).browser, false)

for (const unsafe of [
  'http://localhost:3000/secret.png',
  'http://127.0.0.1/img.png',
  'http://169.254.169.254/latest/meta-data',
  'http://10.0.0.5/logo.png',
  'http://192.168.1.10/a.jpg',
  'http://[::1]/a.png',
  'javascript:alert(1)',
  'file:///etc/passwd',
]) {
  assert.equal(isSafePublicUrl(unsafe), '', `Expected blocked URL: ${unsafe}`)
}
assert.equal(isSafePublicUrl('https://hackclub.com/assets/hackClubLogoRed.svg'), 'https://hackclub.com/assets/hackClubLogoRed.svg')

// 3. Entity & visual query derivation for Hack Club + Zach Latta
{
  const queries = deriveVisualImageQueries({
    userText: 'Make a video explaining Hack Club and founder Zach Latta',
    wantCanvas: 'video',
  })
  assert.ok(queries.some((q) => q.kind === 'logo' && /Hack Club logo/i.test(q.query)))
  assert.ok(queries.some((q) => q.kind === 'portrait' && /Zach Latta/i.test(q.query)))
}

// 4. Presentation & Video image extraction + enrichCanvasWithBrowserMedia
{
  const mockBrowserContext = {
    enabled: true,
    pages: [
      {
        url: 'https://hackclub.com/',
        siteName: 'hackclub.com',
        title: 'Hack Club — Teen Coding Clubs',
        excerpt: 'Founded in 2014 by Zach Latta, a global nonprofit network of high school coding clubs.',
        imageCount: 3,
      },
    ],
    images: [
      {
        id: 'img1',
        url: 'https://hackclub.com/assets/hackClubLogoRed.svg',
        fallbackUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e2/Hack_Club_Flag_Standalone.svg/960px-Hack_Club_Flag_Standalone.svg.png',
        title: 'Hack Club Red Logo',
        source: 'hackclub.com',
        kind: 'logo',
        provider: 'page_img',
      },
      {
        id: 'img2',
        url: 'https://example.org/zach-latta.jpg',
        fallbackUrl: 'https://tse2.mm.bing.net/th/id/OIP.cB28Hughws2C-87kaABE7AHaEO?r=0&pid=Api',
        title: 'Zach Latta portrait',
        source: 'duckduckgo',
        kind: 'portrait',
        provider: 'duckduckgo',
      },
      {
        id: 'img3',
        url: 'https://cdn.hackclub.com/019db4df-dc7a-7270-94b5-df621a60c7ca/splash.png',
        title: 'Hack Club Student Hackathon',
        source: 'hackclub.com',
        kind: 'photo',
        provider: 'page_og',
      },
    ],
  }

  const msgs = [{ role: 'user', content: 'Make a presentation explaining Hack Club and Zach Latta' }]
  const pred = heuristicPredictState(msgs)
  const prepared = prepareChatPayload({ messages: msgs }, pred, { browserContext: mockBrowserContext })
  assert.ok(prepared.systemPrompt.includes('REAL IMAGE ASSETS'))
  assert.ok(prepared.systemPrompt.includes('hackClubLogoRed.svg'))
  assert.ok(prepared.systemPrompt.includes('BROWSER READER AGENT'))

  const rawPres = `<canvas type="presentation">
{
  "title": "Hack Club",
  "theme": "midnight",
  "slides": [
    { "layout": "title", "title": "Hack Club", "subtitle": "Teen builders worldwide" },
    { "layout": "split", "title": "Founded by Zach Latta", "bullets": ["Started in 2014", "By teens, for teens"] },
    {
      "layout": "gallery",
      "title": "Inside Hackathons",
      "gallery": [{ "url": "https://cdn.hackclub.com/019db4df-dc7a-7270-94b5-df621a60c7ca/splash.png", "caption": "Community event" }]
    }
  ]
}
</canvas>`
  const { artifact: rawArt } = extractCanvasArtifact(rawPres)
  const enriched = enrichCanvasWithBrowserMedia(rawArt, mockBrowserContext)
  assert.equal(enriched.slides[0].imageUrl, 'https://hackclub.com/assets/hackClubLogoRed.svg')
  assert.equal(enriched.slides[0].imageKind, 'logo')
  assert.equal(enriched.slides[1].imageUrl, 'https://example.org/zach-latta.jpg')
  assert.ok(enriched.slides[1].imageFallbackUrl?.includes('bing.net'))
  assert.equal(enriched.slides[2].layout, 'gallery')
  assert.equal(enriched.slides[2].gallery.length, 1)

  // Video compilation with logo, avatar, image, collage in Node (no DOM)
  const videoCode = `
api.clear();
api.logo("https://hackclub.com/assets/hackClubLogoRed.svg", 90, 170, 140, { progress: 1 });
api.avatar("https://example.org/zach-latta.jpg", 360, 260, 72, { name: "Zach Latta", role: "Founder", progress: 1 });
api.collage(["https://cdn.hackclub.com/019db4df-dc7a-7270-94b5-df621a60c7ca/splash.png"], 540, 170, 620, 360, { progress: 1 });
`
  const compiled = compileVideoRenderer(videoCode)
  assert.equal(compiled.error, null)
  const noop = () => {}
  const mockCtx = {
    save: noop, restore: noop, beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop,
    quadraticCurveTo: noop, arc: noop, clip: noop, fill: noop, stroke: noop, fillRect: noop,
    fillText: noop, strokeText: noop, drawImage: noop, setLineDash: noop, translate: noop, scale: noop, rotate: noop,
    measureText: (s) => ({ width: String(s || '').length * 8 }),
    createRadialGradient: () => ({ addColorStop: noop }),
    createLinearGradient: () => ({ addColorStop: noop }),
  }
  const tl = buildSceneTimeline([{ id: 's1', title: 'Intro', duration: 5 }])
  const timing = resolveSceneAtTime(tl, 1)
  const err = renderVideoFrame({
    ctx: mockCtx,
    compiledFn: compiled.fn,
    timing,
    themeKey: 'midnight',
    subject: 'Hack Club',
    images: mockBrowserContext.images,
  })
  assert.equal(err, null, `Unexpected video image render error: ${err}`)

  // 4b. HyperFrames Linter, aliases, composeScene, and automatic image fallback showcase
  const lint = lintVideoArtifact({
    scenes: [{ id: 's1', title: 'Intro', duration: 5 }],
    code: 'export default function render(ctx, api) { api.drawText("Hi", 120, 200, { color: api.colors.text }); }',
    images: mockBrowserContext.images,
  })
  assert.equal(lint.usesImages, false)
  assert.ok(lint.warnings.includes('grounded_images_unused_in_code'))
  assert.equal(balanceTrailingDelimiters('if (api.sceneIndex === 0) { api.clear();'), 'if (api.sceneIndex === 0) { api.clear();\n}')

  const rawVideoNoImgs = `<canvas type="video">
{
  "title": "Hack Club Story",
  "subject": "Hack Club",
  "scenes": [
    { "id": "s1", "title": "What is Hack Club?", "duration": 5, "caption": "Teen coding clubs." },
    { "id": "s2", "title": "Founded by Zach Latta", "duration": 5, "caption": "Started in 2014." }
  ]
}
\`\`\`js
api.composeScene();
\`\`\`
</canvas>`
  const { artifact: rawVid } = extractCanvasArtifact(rawVideoNoImgs)
  const enrichedVid = enrichCanvasWithBrowserMedia(rawVid, mockBrowserContext)
  assert.equal(enrichedVid.scenes[0].imageUrl, 'https://hackclub.com/assets/hackClubLogoRed.svg')
  assert.equal(enrichedVid.scenes[0].imageKind, 'logo')
  assert.equal(enrichedVid.scenes[1].imageUrl, 'https://example.org/zach-latta.jpg')
  assert.equal(enrichedVid.scenes[1].imageKind, 'portrait')

  const composeCompiled = compileVideoRenderer(enrichedVid.code)
  assert.equal(composeCompiled.error, null)
  const vidTl = buildSceneTimeline(enrichedVid.scenes)
  assert.equal(
    renderVideoFrame({
      ctx: mockCtx,
      compiledFn: composeCompiled.fn,
      timing: resolveSceneAtTime(vidTl, 1.5),
      themeKey: 'midnight',
      subject: 'Hack Club',
      images: enrichedVid.images,
    }),
    null
  )

  // Also test image-less imperative user code triggers drawAutoVisualShowcase cleanly when grounded images exist
  let fillCalls = 0
  const spyCtx = { ...mockCtx, fill: () => { fillCalls++ } }
  const textOnlyCompiled = compileVideoRenderer('api.clear(); api.drawText("No image call", 120, 220, { color: api.colors.text }); api.blurInText("Clean land", 120, 280);')
  assert.equal(
    renderVideoFrame({
      ctx: spyCtx,
      compiledFn: textOnlyCompiled.fn,
      timing: resolveSceneAtTime(vidTl, 1.5),
      themeKey: 'midnight',
      subject: 'Hack Club',
      images: enrichedVid.images,
    }),
    null
  )
  assert.ok(fillCalls >= 2, 'Expected auto visual showcase card to draw logo/media when JS omitted image calls')

  // 4c. Separate quota routing checks:
  // - Emotion detection calls Experiential Clef FIRST even if GEMINI_API_KEY is also set
  // - Browser action routing calls gemini-decision-1 FIRST, then gemini-decision-2 on 429
  const realFetch = globalThis.fetch
  const seenBrowserModels = []
  const seenEmotionUrls = []
  globalThis.fetch = async (url, init) => {
    const u = String(url)
    if (u.includes('/v1/systemone')) {
      seenEmotionUrls.push(u)
      return new Response(
        JSON.stringify({
          answers: {
            mood: { choice: 'calm' },
            angerScore: { score: 0 },
            approach: { choice: 'steady' },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    }
    if (u.includes('/v1beta/decisions')) {
      const payload = JSON.parse(init.body)
      seenBrowserModels.push(payload.model)
      if (payload.model === 'gemini-decision-1') {
        return new Response('rate limited', { status: 429 })
      }
      return new Response(
        JSON.stringify({
          answers: {
            nextAction: { choice: 'el_1' },
            needsScroll: { noul: 0.1 },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    }
    return realFetch(url, init)
  }
  try {
    const emotionAnswers = await callSystemOne({
      state: 'I feel calm today',
      questions: { mood: { type: 'choice', instructions: 'mood', criteria: { calm: 'calm' } } },
      env: {
        EXPERIENTIAL_API_KEY: 'exp-test-key',
        GEMINI_API_KEY: 'AIzaTestFakeKeyForUnitCheck',
      },
      prefer: 'experiential',
    })
    assert.equal(emotionAnswers?.mood?.choice, 'calm')
    assert.equal(seenEmotionUrls.length, 1, 'Expected Experiential Clef called first for emotion understanding')

    const step = await chooseBrowserActionWithDecisions({
      goal: 'Open the Hack Club starter guide',
      pageUrl: 'https://hackclub.com',
      elements: [
        { tag: 'a', text: 'Donate' },
        { tag: 'button', text: 'Start a club' },
      ],
      env: {
        EXPERIENTIAL_API_KEY: 'exp-test-key',
        GEMINI_API_KEY: 'AIzaTestFakeKeyForUnitCheck',
      },
    })
    assert.deepEqual(seenBrowserModels, ['gemini-decision-1', 'gemini-decision-2'])
    assert.equal(step.action, 'click')
    assert.equal(step.index, 1)
    assert.equal(step.element.text, 'Start a club')
    assert.equal(step.source, 'decisions')
  } finally {
    globalThis.fetch = realFetch
  }
}

// 5. Live Browser Reader Agent smoke check against Hack Club + Zach Latta
{
  const liveCtx = await runBrowserReaderAgent({
    messages: [{ role: 'user', content: 'Make a video explaining Hack Club and Zach Latta' }],
    wantCanvas: 'video',
    searchQuery: 'Hack Club Zach Latta',
    plugins: { browser: true },
  })
  console.log('LIVE_BROWSER_READER_SUMMARY', {
    enabled: liveCtx.enabled,
    pages: liveCtx.pages.map((p) => p.url),
    imagesCount: liveCtx.images.length,
    kinds: liveCtx.images.map((i) => i.kind),
    providers: liveCtx.providers,
  })
  assert.equal(liveCtx.enabled, true)
  assert.ok(liveCtx.images.length >= 2, 'Expected Browser Reader to discover real Hack Club / Zach Latta images live')
}

// 6. Playwright E2E check: Presentation with real grounded images renders <img> cards cleanly in Canvas
const PORT = 4176
const BASE_URL = `http://127.0.0.1:${PORT}`

function startPreviewServer() {
  return new Promise((resolve, reject) => {
    const proc = spawn(
      'npx',
      ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
      { cwd: process.cwd(), detached: true, stdio: ['ignore', 'pipe', 'pipe'] }
    )
    const timeout = setTimeout(() => {
      proc.kill()
      reject(new Error('vite preview timed out starting'))
    }, 15000)

    const onData = (chunk) => {
      const s = chunk.toString()
      if (s.includes(String(PORT)) || s.includes('Local:')) {
        clearTimeout(timeout)
        resolve(proc)
      }
    }
    proc.stdout.on('data', onData)
    proc.stderr.on('data', onData)
    proc.on('exit', (code) => {
      clearTimeout(timeout)
      reject(new Error(`vite preview exited early with code ${code}`))
    })
  })
}

const server = await startPreviewServer()
let browser
try {
  browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()

  await page.route('**/api/auth', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ user: { id: 'usr_demo', email: 'alex@uni.edu', name: 'Alex' }, authConfigured: true, tursoConfigured: false }),
    })
  )
  await page.route('**/api/sessions*', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ enabled: false }) })
  )

  const pngBytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  )
  await page.route('**/api/media*', (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', body: pngBytes })
  )

  let sentPlugins = null
  await page.route('**/api/chat', async (route) => {
    const body = route.request().postDataJSON()
    sentPlugins = body?.plugins
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        reply: 'Built your Hack Club presentation with real visuals.',
        artifact: extractCanvasArtifact(`<canvas type="presentation">
{
  "title": "Hack Club",
  "theme": "midnight",
  "slides": [
    {
      "layout": "title",
      "kicker": "Global Teen Hackers",
      "title": "Hack Club",
      "subtitle": "By teens, for teens.",
      "imageUrl": "https://hackclub.com/assets/hackClubLogoRed.svg",
      "imageKind": "logo",
      "imageAlt": "Hack Club logo",
      "imageCaption": "hackclub.com"
    }
  ]
}
</canvas>`).artifact,
      }),
    })
  })

  await page.addInitScript(() => {
    localStorage.setItem(
      'ocita-chat-v2',
      JSON.stringify({
        state: {
          deviceId: 'dev_browser_test',
          activeId: 's_empty',
          prefs: { theme: 'night', reduceMotion: true },
          sessions: [{ id: 's_empty', title: 'New conversation', createdAt: Date.now(), updatedAt: Date.now(), mood: null, messages: [], safetyAcknowledged: false }],
        },
        version: 5,
      })
    )
  })

  await page.goto(`${BASE_URL}/#chat`, { waitUntil: 'networkidle' })
  const composer = page.locator('#ocita-composer')
  await composer.fill('Make a presentation about Hack Club')
  await composer.press('Enter')

  await page.waitForSelector('img[alt="Hack Club logo"]', { timeout: 10000 })
  assert.equal(sentPlugins?.browser, true, 'Browser Reader Agent must be enabled by default')
  const imgSrc = await page.locator('img[alt="Hack Club logo"]').getAttribute('src')
  assert.ok(imgSrc && imgSrc.includes('/api/media?url='), 'Slide image should route through /api/media proxy')

  console.log('BROWSER_MEDIA_CHECK_PASSED')
} finally {
  if (browser) await browser.close()
  try {
    process.kill(-server.pid, 'SIGKILL')
  } catch {
    server.kill('SIGKILL')
  }
}
