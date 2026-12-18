import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import {
  extractCanvasArtifact,
  extractPartialCanvasDraft,
  prepareChatPayload,
  stitchCanvasContinuation,
} from '../shared/companion.js'
import { extractOpenUiBlock } from '../shared/openui.js'
import { heuristicPredictState } from '../shared/clef.js'

const require = createRequire(import.meta.url)
const { chromium } = require('/tmp/pw-tools/node_modules/playwright')

// 1. TokenEconomizer tool pruning & history compaction checks
{
  const longHistory = Array.from({ length: 12 }, (_, i) => ({
    role: i % 2 === 0 ? 'user' : 'assistant',
    content: `Turn ${i}: ${'word '.repeat(90)}`,
  }))
  longHistory.push({ role: 'user', content: 'I am overwhelmed about tomorrow.' })

  const prediction = heuristicPredictState(longHistory)
  const prepared = prepareChatPayload(
    { messages: longHistory, plugins: { tokenEconomizer: true, openui: true, canvasStudio: true, webSearch: true } },
    prediction
  )

  assert.ok(prepared.economizerStats.prunedTools.includes('canvasStudio'), 'Expected canvasStudio pruned on emotional chat turn')
  assert.ok(prepared.economizerStats.savedTokensEst >= 900, 'Expected substantial token savings from pruning')
  assert.ok(prepared.economizerStats.historyCompactedTurns > 0, 'Expected middle turns compacted')
  assert.ok(!/CANVAS MODE — PROGRAMMATIC EXPLAINER VIDEO/i.test(prepared.systemPrompt), 'Pruned Video prompt must be omitted')
}

// 2. OpenUI Balanced Parser & Extractor
{
  const rawReply = `Here are three crisp moves to prepare tonight without burning out.

<openui>
root = Card([hdr, stats, list, btns])
hdr = CardHeader("Exam Sprint Plan", "One small loop at a time")
stats = MetricsRow([Metric("25m", "Focus block"), Metric("5m", "Break")])
list = CheckList(["Skim lecture 4 summary", "Solve 2 practice problems"])
btns = Buttons([Button("Code video explainer", @OpenCanvas("video", "Dynamic programming"), "primary"), Button("Breathe", @OpenBreathing(), "secondary")])
</openui>`

  const { reply, openuiAst } = extractOpenUiBlock(rawReply)
  assert.equal(reply, 'Here are three crisp moves to prepare tonight without burning out.')
  assert.equal(openuiAst?.root?.type, 'Card')
  assert.equal(openuiAst.root.args[0].length, 4)
  assert.equal(openuiAst.root.args[0][3].args[0][0].args[1].__openuiAction, 'OpenCanvas')
}

// 3. Partial Canvas Salvage (Presentation & Video truncation recovery + stitch continuation)
{
  const truncatedPres = `<canvas type="presentation">
{
  "title": "Binary Trees",
  "theme": "midnight",
  "slides": [
    { "layout": "title", "title": "Intro", "subtitle": "Hierarchical nodes" },
    { "layout": "split", "title": "Traversal", "bullets": ["Preorder", "Inorder"] },
    { "layout": "bullets", "title": "Cut off mid slide...`

  const salvagedPres = extractCanvasArtifact(truncatedPres)
  assert.ok(salvagedPres.artifact, 'Should recover completed slides from truncated JSON')
  assert.equal(salvagedPres.artifact.slides.length, 2)
  assert.equal(salvagedPres.artifact.incomplete, true)
  assert.ok(salvagedPres.artifact.rawPrefix.includes('"Binary Trees"'))

  const truncatedVideo = `<canvas type="video">
{
  "title": "Sorting Intro",
  "subject": "Algorithms",
  "scenes": [
    { "id": "s1", "title": "Unsorted List", "duration": 5, "caption": "Start with unsorted numbers." },
    { "id": "s2", "title": "Swap Pass", "duration": 6, "caption": "Compare neighbors cleanly." }
  ]
}
\`\`\`js
api.clear();
api.title("Sorting Intro", api.scene.title, 1);
const arr = [5, 2, 8];
api.rect(200, 280, 90, 80, { label: "5",`

  const salvagedVideo = extractCanvasArtifact(truncatedVideo)
  assert.ok(salvagedVideo.artifact, 'Should salvage partial video artifact instead of losing work')
  assert.equal(salvagedVideo.artifact.incomplete, true)
  assert.ok(salvagedVideo.artifact.partialCode.includes('const arr = [5, 2, 8]'))
  assert.ok(salvagedVideo.artifact.code.includes('api.clear()'), 'Safe executable prefix preserved!')

  const partialDraft = extractPartialCanvasDraft(truncatedVideo)
  assert.equal(partialDraft.closed, false)
  const stitched = stitchCanvasContinuation(
    partialDraft.rawPrefix,
    ` stroke: api.colors.accent });
api.formula("O(n^2)", 640, 480);
\`\`\`
</canvas>`
  )
  const completedVideo = extractCanvasArtifact(stitched)
  assert.ok(completedVideo.artifact)
  assert.equal(Boolean(completedVideo.artifact.incomplete), false)
  assert.ok(completedVideo.artifact.code.includes('api.formula("O(n^2)"'))
}

// 4. End-to-end Playwright SSE mid-canvas drop -> Auto-resume from checkpoint (no rewrite from scratch)
const PORT = 4175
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

async function runE2E() {
  const server = await startPreviewServer()
  let browser
  let sawResumeDraft = false

  try {
    browser = await chromium.launch()
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()

    await page.route('**/api/auth', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user: { id: 'usr_demo', email: 'alex@uni.edu', name: 'Alex' },
          authConfigured: true,
          tursoConfigured: false,
        }),
      })
    )
    await page.route('**/api/sessions*', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ enabled: false }) })
    )

    let chatCalls = 0
    const partialChunk = `<canvas type="video">\n{"title":"Heap Sort","scenes":[{"id":"s1","title":"Max Heap","duration":5,"caption":"Build heap."}]}\n\`\`\`js\napi.clear();\napi.title("Heap Sort", api.scene.title, 1);`

    await page.route('**/api/chat', async (route) => {
      chatCalls++
      const body = route.request().postDataJSON()

      if (chatCalls === 1) {
        // Attempt 1 streams partial canvas_raw then terminates unexpectedly BEFORE `done`
        const sse =
          `data: ${JSON.stringify({ type: 'status', stage: 'canvas' })}\n\n` +
          `data: ${JSON.stringify({ type: 'reply', delta: 'Building Heap Sort video...' })}\n\n` +
          `data: ${JSON.stringify({ type: 'canvas_raw', delta: partialChunk })}\n\n`
        return route.fulfill({
          status: 200,
          contentType: 'text/event-stream; charset=utf-8',
          body: sse,
        })
      }

      // Attempt 2 must receive resumeDraft.rawPrefix with the partial canvas saved!
      if (body?.resumeDraft?.rawPrefix?.includes('"Heap Sort"')) {
        sawResumeDraft = true
      }

      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          reply: 'Finished Heap Sort video cleanly with balanced OpenUI tips!',
          openui: extractOpenUiBlock(`<openui>\nroot = Callout("Tip", "Check heapify steps")\n</openui>`).openuiAst,
          artifact: extractCanvasArtifact(`${partialChunk}\napi.formula("O(n log n)", 640, 460);\n\`\`\`\n</canvas>`).artifact,
          mood: 'calm',
        }),
      })
    })

    await page.addInitScript(() => {
      localStorage.setItem(
        'ocita-chat-v2',
        JSON.stringify({
          state: {
            deviceId: 'dev_plugin',
            activeId: 's_empty',
            prefs: { theme: 'night', reduceMotion: true },
            sessions: [
              {
                id: 's_empty',
                title: 'New conversation',
                createdAt: Date.now(),
                updatedAt: Date.now(),
                mood: null,
                messages: [],
                safetyAcknowledged: false,
              },
            ],
          },
          version: 4,
        })
      )
    })

    await page.goto(`${BASE_URL}/#chat`, { waitUntil: 'networkidle' })
    const composer = page.locator('#ocita-composer')
    await composer.fill('Make a programmatic video explaining heap sort')
    await composer.press('Enter')

    await page.waitForSelector('text=Finished Heap Sort video cleanly', { timeout: 10000 })
    assert.ok(sawResumeDraft, 'Attempt 2 retry MUST carry saved resumeDraft.rawPrefix instead of rewriting from scratch')
    const canvasVisible = await page.getByLabel('Study and Presentation Canvas').isVisible()
    assert.ok(canvasVisible, 'Canvas panel must open cleanly with resumed video')

    console.log('PLUGINS_OPENUI_RESUME_PASSED')
  } finally {
    if (browser) await browser.close()
    try {
      process.kill(-server.pid, 'SIGKILL')
    } catch {
      server.kill('SIGKILL')
    }
  }
}

await runE2E()
