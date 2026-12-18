import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('/tmp/pw-tools/node_modules/playwright')

const PORT = 4174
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

async function run() {
  const server = await startPreviewServer()
  let browser

  try {
    browser = await chromium.launch()
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()

    let simulateOnline = false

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
    await page.route('**/api/chat', async (route) => {
      if (!simulateOnline) {
        return route.abort('failed')
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          reply: 'Live server back online: here is the updated full explanation.',
          mood: 'calm',
          options: ['Next question'],
          inviteGame: 'none',
          inviteBreathing: false,
        }),
      })
    })

    await page.addInitScript(() => {
      localStorage.setItem(
        'ocita-chat-v2',
        JSON.stringify({
          state: {
            deviceId: 'dev_resilience',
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
    await composer.fill('Make a programmatic video explaining binary search trees')
    await composer.press('Enter')

    // Even with /api/chat aborting ("failed"), user must get the starter video in Canvas + offline retry pill
    await page.waitForSelector('text=Offline mode', { timeout: 10000 })
    const artifactVisible = await page.locator('[data-artifact-card="true"]').isVisible()
    const canvasHeaderVisible = await page.getByLabel('Study and Presentation Canvas').isVisible()
    const errorVisible = await page.locator('[role="alert"]').isVisible().catch(() => false)

    if (!artifactVisible || !canvasHeaderVisible) {
      throw new Error(`Expected offline Canvas starter video to render (card=${artifactVisible}, canvas=${canvasHeaderVisible})`)
    }
    if (errorVisible) {
      throw new Error('Unexpected blocking error alert shown during offline continuity')
    }

    // Now restore network and click "Retry live AI" -> upgrades the exact reply seamlessly
    simulateOnline = true
    await page.getByRole('button', { name: /Retry live AI/i }).click()
    await page.waitForSelector('text=Live server back online: here is the updated full explanation.', {
      timeout: 8000,
    })

    console.log('OFFLINE_RESILIENCE_PASSED')
  } finally {
    if (browser) await browser.close()
    try {
      process.kill(-server.pid, 'SIGKILL')
    } catch {
      server.kill('SIGKILL')
    }
  }
}

run().catch((err) => {
  console.error('OFFLINE_RESILIENCE_FAILED:', err)
  process.exit(1)
})
