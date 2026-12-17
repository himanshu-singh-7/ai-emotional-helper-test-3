import { createServer } from 'vite'
import assert from 'node:assert/strict'
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
try {
  const mod = await server.ssrLoadModule('/src/lib/videoRuntime.js')
  const artifact = {
    title: 'How Google Search Works',
    theme: 'midnight',
    scenes: [{ id: 's1', title: 'You Search', duration: 5, caption: 'Type query' }],
    code: 'api.clear(); api.text("ok", 640, 360, { align: "center" });',
  }
  const html = mod.videoToHtml(artifact)
  assert.ok(html.includes('function buildSceneTimeline'), 'runtime source should be included')
  assert.ok(html.includes('const VIDEO_WIDTH = 1280'), 'constants should be included')
  assert.ok(!/\bexport\s+/.test(html), 'no export statements should remain in classic script')
  // Extract inline script and syntax-check it in a Function.
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1]
  new Function(script)
  console.log('videoToHtml standalone script syntax OK, bytes:', html.length)
} finally {
  await server.close()
}
