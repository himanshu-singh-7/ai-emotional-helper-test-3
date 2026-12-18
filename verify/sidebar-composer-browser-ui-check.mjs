import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { detectBrowserIntent, extractUrlsFromTurn } from '../shared/plugins.js'
import { prepareChatPayload } from '../shared/companion.js'
import { runInteractiveBrowserSession } from '../shared/browserAgent.js'
import { heuristicPredictState } from '../shared/clef.js'

const require = createRequire(import.meta.url)
const { chromium } = require('/tmp/pw-tools/node_modules/playwright')

// 1. Unit checks: bare domain extraction + "use browser" detection + payload directive
{
  const urls1 = extractUrlsFromTurn([{ role: 'user', content: 'ferasetu.com' }])
  assert.deepEqual(urls1, ['https://ferasetu.com'])

  const urls2 = extractUrlsFromTurn([
    { role: 'user', content: 'check ferasetu.com' },
    { role: 'assistant', content: 'Sure.' },
    { role: 'user', content: 'use browser' },
  ])
  assert.deepEqual(urls2, ['https://ferasetu.com'])

  assert.equal(detectBrowserIntent('use browser'), true)
  assert.equal(detectBrowserIntent('open ferasetu.com'), true)

  const pred = heuristicPredictState([{ role: 'user', content: 'use browser' }])
  const prepared = prepareChatPayload(
    {
      messages: [{ role: 'user', content: 'use browser' }],
      wantBrowser: true,
      plugins: { browserReader: true, tokenEconomizer: true },
    },
    pred
  )
  assert.match(prepared.systemPrompt, /LIVE BROWSER PANEL/i)
}

// 2. Real SPA browser session check for ferasetu.com
{
  const session = await runInteractiveBrowserSession({
    url: 'https://ferasetu.com',
    messages: [{ role: 'user', content: 'ferasetu.com' }],
    goal: 'Inspect ferasetu.com',
  })
  assert.equal(session.type, 'browser')
  assert.ok(session.steps.length >= 1, 'Expected at least 1 browser step')
  assert.ok(session.pages.length >= 1, 'Expected fetched page metadata for ferasetu.com')
  assert.ok(session.pages[0].url.startsWith('https://ferasetu.com'))
  assert.ok(session.pages[0].excerpt.length > 40, 'Expected non-empty SPA content for ferasetu.com')
}

// 3. Responsive Playwright UI & Live Browser Canvas E2E check
const PORT = 4178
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

function buildSeedState(theme = 'paper') {
  const now = Date.now()
  const day = 86400_000
  return {
    version: 5,
    state: {
      deviceId: 'dev-ui-test',
      sessions: [
        {
          id: 'sess-today',
          title: 'Debugging API latency spikes in edge worker',
          createdAt: now - 3600_000,
          updatedAt: now - 600_000,
          mood: null,
          safetyAcknowledged: false,
          messages: [
            { id: 'm1', role: 'user', at: now - 610_000, content: 'Let us inspect our edge worker latency.' },
            { id: 'm2', role: 'assistant', at: now - 600_000, content: 'Opened the trace summary for your worker.' },
          ],
        },
        {
          id: 'sess-yesterday',
          title: 'Late-night grounding before tomorrow demo',
          createdAt: now - day - 3600_000,
          updatedAt: now - day - 1800_000,
          mood: 'anxious',
          safetyAcknowledged: false,
          messages: [{ id: 'm3', role: 'user', at: now - day - 1800_000, content: 'Need a calm reset.' }],
        },
        {
          id: 'sess-week',
          title: 'Algorithm visualization brainstorm',
          createdAt: now - 4 * day,
          updatedAt: now - 3 * day,
          mood: null,
          safetyAcknowledged: false,
          messages: [{ id: 'm4', role: 'user', at: now - 3 * day, content: 'Explain quicksort visually.' }],
        },
      ],
      activeId: 'sess-today',
      prefs: {
        theme,
        pacing: 'normal',
        messageLength: 'balanced',
        textSize: 'md',
        reduceMotion: false,
        plugins: {
          tokenEconomizer: true,
          openui: true,
          canvasStudio: true,
          webSearch: true,
          browser: true,
        },
      },
      gameStats: { chessWins: 0, rpsWins: 0, quizWins: 0 },
      memories: [],
    },
  }
}

const server = await startPreviewServer()
let browser

try {
  browser = await chromium.launch({ headless: true })

  for (const theme of ['paper', 'night']) {
    for (const vp of [
      { width: 1440, height: 900, mobile: false },
      { width: 1280, height: 800, mobile: false },
      { width: 375, height: 812, mobile: true },
    ]) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } })
      const seed = buildSeedState(theme)

      await ctx.addInitScript((stateJson) => {
        localStorage.setItem('ocita-chat-v2', stateJson)
      }, JSON.stringify(seed))

      await ctx.route('**/api/**', async (route) => {
        const url = route.request().url()
        if (url.endsWith('/api/auth') || url.includes('/api/auth?') || url.includes('/api/auth/')) {
          return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              user: { id: 'usr_demo', email: 'alex@uni.edu', name: 'Alex' },
              authConfigured: true,
              tursoConfigured: false,
            }),
          })
        }
        if (url.includes('/api/sessions')) {
          return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ enabled: false }),
          })
        }
        if (url.includes('/api/chat')) {
          const browserArtifact = {
            id: 'browser-ferasetu-live',
            type: 'browser',
            title: 'FeraSetu — Your business is yours.',
            currentUrl: 'https://ferasetu.com',
            faviconUrl: '',
            status: 'done',
            summary: 'FeraSetu helps merchants run billing and inventory cleanly.',
            pages: [
              {
                url: 'https://ferasetu.com',
                siteName: 'FeraSetu',
                title: 'FeraSetu — Your business is yours.',
                description: 'AI operating layer for Indian MSMEs.',
                excerpt: 'FeraSetu helps merchants run billing and inventory cleanly.',
                faviconUrl: '',
              },
            ],
            elements: [
              { tag: 'link', label: 'Explore FeraSetu', url: 'https://ferasetu.com/#features' },
            ],
            images: [],
            steps: [
              {
                id: 'step-1',
                action: 'navigate',
                target: 'https://ferasetu.com',
                status: 'ok',
                detail: 'Loaded SPA via Jina Chrome Reader',
                router: 'gemini-decision-1',
              },
            ],
          }
          const sse = [
            `data: ${JSON.stringify({ type: 'status', stage: 'browser' })}\n\n`,
            `data: ${JSON.stringify({ type: 'browser_step', artifact: browserArtifact })}\n\n`,
            `data: ${JSON.stringify({ type: 'reply', delta: 'Opened ferasetu.com in the Browser panel on the right.' })}\n\n`,
            `data: ${JSON.stringify({ type: 'done', reply: 'Opened ferasetu.com in the Browser panel on the right.', liveBrowserArtifact: browserArtifact, source: 'test' })}\n\n`,
          ].join('')
          return route.fulfill({
            status: 200,
            contentType: 'text/event-stream; charset=utf-8',
            body: sse,
          })
        }
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true }),
        })
      })

      const pageErrors = []
      const page = await ctx.newPage()
      page.on('pageerror', (err) => pageErrors.push(err?.stack || err?.message || String(err)))
      await page.goto(`${BASE_URL}/#chat`, { waitUntil: 'networkidle' })
      if (pageErrors.length) throw new Error(`PageErrors: ${pageErrors.join('\n')}`)
      await page.waitForSelector('#ocita-composer', { timeout: 10000 })
      await page.waitForTimeout(250)

      // Check theme class
      const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'))
      assert.equal(isDark, theme === 'night', `Expected dark=${theme === 'night'} on theme ${theme}`)

      // No horizontal overflow at this viewport
      const overflow = await page.evaluate(() => ({
        scrollW: document.documentElement.scrollWidth,
        innerW: window.innerWidth,
      }))
      assert.ok(
        overflow.scrollW <= overflow.innerW,
        `Horizontal overflow in ${theme} @ ${vp.width}x${vp.height}: ${overflow.scrollW} > ${overflow.innerW}`
      )

      if (!vp.mobile) {
        // Desktop Sidebar checks
        const sidebar = page.locator('aside[aria-label="Sidebar"]')
        const sidebarBox = await sidebar.boundingBox()
        assert.ok(sidebarBox && sidebarBox.width >= 260 && sidebarBox.width <= 284, `Expected desktop sidebar 260-284px, got ${sidebarBox?.width}`)

        const sidebarText = await sidebar.innerText()
        assert.ok(sidebarText.includes('New chat'), 'Sidebar must show New chat button')
        assert.ok(sidebarText.includes('Today'), 'Sidebar must show Today group')
        assert.ok(sidebarText.includes('Yesterday'), 'Sidebar must show Yesterday group')
        assert.ok(sidebarText.includes('Previous 7 Days'), 'Sidebar must show Previous 7 Days group')

        const activeBtn = page.locator('aside[aria-label="Sidebar"] button[aria-current="page"]')
        assert.equal(await activeBtn.count(), 1, 'Active conversation must set aria-current="page"')

        // Search filter check
        const searchInput = page.locator('aside[aria-label="Sidebar"] input[aria-label="Search conversations"]')
        await searchInput.fill('quicksort')
        await page.waitForTimeout(100)
        const filteredText = await sidebar.innerText()
        assert.ok(filteredText.includes('Algorithm visualization brainstorm'))
        assert.ok(!filteredText.includes('Debugging API latency spikes'))
        await searchInput.fill('')
      } else {
        // Below 768px: desktop fixed sidebar collapses out of view
        const desktopSidebarCount = await page.locator('aside[aria-label="Sidebar"]:visible').count()
        assert.equal(desktopSidebarCount, 0, 'Desktop sidebar should not be visible at 375px')
      }

      // Composer checks: disabled Send when empty, Shift+Enter newline auto-grow, Enter submits & opens Browser canvas
      const sendBtn = page.locator('button[aria-label="Send message"]')
      assert.equal(await sendBtn.isDisabled(), true, 'Send button must be disabled when input is empty')

      const composer = page.locator('#ocita-composer')
      const singleLineHeight = await composer.evaluate((el) => el.getBoundingClientRect().height)
      await composer.click()
      await composer.type('Line one')
      await composer.press('Shift+Enter')
      await composer.type('Line two')
      await composer.press('Shift+Enter')
      await composer.type('Line three')
      await page.waitForTimeout(80)
      const multiLineHeight = await composer.evaluate((el) => el.getBoundingClientRect().height)
      assert.ok(
        multiLineHeight > singleLineHeight + 12,
        `Expected composer to auto-grow on Shift+Enter (${singleLineHeight} -> ${multiLineHeight})`
      )
      assert.equal(await sendBtn.isDisabled(), false, 'Send button must enable when draft is non-empty')

      // Clear & test ferasetu.com opening live Browser canvas on 1280px light run
      if (vp.width === 1280 && theme === 'paper') {
        await composer.fill('ferasetu.com')
        await sendBtn.click()
        await page.waitForSelector('text=FeraSetu — Your business is yours.', { timeout: 10000 })
        await page.waitForSelector('text=FeraSetu helps merchants run billing and inventory cleanly.', { timeout: 10000 })
        const overflowAfterCanvas = await page.evaluate(() => ({
          scrollW: document.documentElement.scrollWidth,
          innerW: window.innerWidth,
        }))
        assert.ok(
          overflowAfterCanvas.scrollW <= overflowAfterCanvas.innerW,
          `Overflow after opening Browser Canvas at 1280x800: ${overflowAfterCanvas.scrollW} > ${overflowAfterCanvas.innerW}`
        )
      }

      await ctx.close()
    }
  }
} finally {
  if (browser) await browser.close()
  try {
    process.kill(-server.pid)
  } catch {}
}

console.log('SIDEBAR_COMPOSER_BROWSER_UI_CHECK_PASSED')
