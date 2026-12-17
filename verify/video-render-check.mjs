// Verifies Canvas video extraction, compilation, and frame rendering.
// Run: node verify/video-render-check.mjs
import assert from 'node:assert/strict'
import { extractCanvasArtifact } from '../shared/companion.js'
import {
  buildFallbackVideoCode,
  buildSceneTimeline,
  compileVideoRenderer,
  renderVideoFrame,
  resolveSceneAtTime,
} from '../src/lib/videoRuntimeCore.js'

function mockCtx() {
  const grad = { addColorStop() {} }
  const calls = { fillText: 0, stroke: 0, fill: 0 }
  return {
    calls,
    globalAlpha: 1,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    save() {},
    restore() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    arc() {},
    stroke() { calls.stroke++ },
    fill() { calls.fill++ },
    fillRect() {},
    fillText() { calls.fillText++ },
    setLineDash() {},
    translate() {},
    rotate() {},
    measureText(s) { return { width: String(s).length * 8 } },
    createRadialGradient() { return grad },
  }
}

const META = {
  title: 'How Google Search Works',
  subject: 'Search engines',
  theme: 'midnight',
  fps: 30,
  scenes: [
    { id: 's1', title: 'You Search', duration: 5, caption: 'You type a query into Google and hit enter.' },
    { id: 's2', title: 'Crawling', duration: 6, caption: 'Googlebot follows links across the web to find pages.' },
    { id: 's3', title: 'Indexing', duration: 6, caption: 'Pages are stored in a massive index by keyword.' },
    { id: 's4', title: 'Ranking', duration: 7, caption: 'Google scores pages by relevance signals like keywords and freshness.' },
    { id: 's5', title: 'PageRank', duration: 6, caption: 'Pages with more quality links pointing to them tend to rank higher.' },
    { id: 's6', title: 'Results Page', duration: 6, caption: 'You see organic results and ads, ranked by that score.' },
    { id: 's7', title: 'Takeaway', duration: 5, caption: "Crawl, index, rank, serve — that's the core loop." },
  ],
}

const VALID_CODE = `
api.clear();
api.grid(64, 0.05);
api.title(api.scene.title, "How Google Search Works", 1);
const p = api.easeOut(api.sp);
if (api.sceneIndex === 0) {
  const bx = 280, by = 250, bw = 720, bh = 80;
  api.card(bx, by, bw, bh, { fill: api.colors.surface, radius: 16, alpha: 1 });
  api.rect(bx, by, bw, bh, { stroke: api.colors.accent, width: 2, radius: 16, alpha: p });
  const typed = "how does google work?".slice(0, Math.floor(p * 24));
  api.text(typed, bx + 40, by + 52, { size: 28, color: api.colors.ink, alpha: p });
  const gx = 940, gy = 420;
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const r = 50 + 15 * Math.sin(api.t + i);
    api.line(gx, gy, gx + Math.cos(ang) * r, gy + Math.sin(ang) * r, { color: api.colors.muted, width: 1, alpha: p * 0.4 });
  }
} else if (api.sceneIndex === 1) {
  const nodes = [{ x: 200, y: 200 }, { x: 420, y: 140 }, { x: 640, y: 240 }];
  nodes.forEach((n, i) => {
    api.circle(n.x, n.y, 12, { fill: api.colors.surface, stroke: api.colors.ink, width: 2, alpha: 1 });
    api.text(\`P\${i + 1}\`, n.x, n.y + 4, { size: 14, color: api.colors.ink, align: "center", alpha: 1 });
  });
  api.text("googlebot crawls links", 640, 640, { size: 18, color: api.colors.muted, align: "center", alpha: p });
} else if (api.sceneIndex === 2) {
  api.text("id: " + 100, 380, 258, { size: 14, color: api.colors.muted, alpha: 1 });
} else if (api.sceneIndex === 3) {
  const results = [{ label: "page a", score: 0.9, match: "keywords" }];
  results.forEach((r, i) => {
    const barW = 520 * r.score * p;
    api.rect(120, 250 + i * 75, barW, 32, { fill: api.colors.accent, radius: 8, alpha: 1 });
  });
} else if (api.sceneIndex === 4) {
  const r = 14 + 2 * 9 * p;
  api.circle(680, 300, r, { fill: api.colors.accent, stroke: api.colors.ink, width: 2, alpha: 1 });
  api.text(\`links: \${2}\`, 680, 300 + r + 20, { size: 12, color: api.colors.muted, align: "center", alpha: 1 });
} else if (api.sceneIndex === 5) {
  const adAlpha = api.clamp(api.sub(p, 0.2, 0.6));
  api.card(120, 240, 560, 70, { fill: api.colors.surface, radius: 8, alpha: adAlpha });
  api.text("best pizza in town - local guide", 140, 375, { size: 18, color: api.colors.ink, alpha: adAlpha });
} else {
  api.text("Crawl, index, rank, serve", 640, 360, { size: 30, color: api.colors.accent, align: "center", alpha: p });
}
`

function renderAllScenes(artifact) {
  const compiled = compileVideoRenderer(artifact.code)
  assert.equal(compiled.error, null, `compile failed: ${compiled.error}`)
  const timeline = buildSceneTimeline(artifact.scenes)
  const couldRender = []
  for (const scene of timeline.scenes) {
    for (const frac of [0, 0.5, 1]) {
      const timing = resolveSceneAtTime(timeline, scene.start + scene.duration * frac)
      const ctx = mockCtx()
      const err = renderVideoFrame({
        ctx,
        compiledFn: compiled.fn,
        timing,
        themeKey: artifact.theme,
        subject: artifact.subject,
      })
      assert.equal(err, null, `scene ${scene.index + 1} frame failed: ${err}`)
    }
    couldRender.push(scene.id)
  }
  return { couldRender, timeline }
}

// 1. Valid closed artifact preserves the supplied code and renders every scene.
{
  const reply = `Here is your video.\n<canvas type="video">\n${JSON.stringify(META)}\n\`\`\`js\n${VALID_CODE}\n\`\`\`\n</canvas>`
  const { reply: clean, artifact } = extractCanvasArtifact(reply)
  assert.ok(artifact, 'artifact should parse')
  assert.equal(artifact.type, 'video')
  assert.equal(artifact.scenes.length, 7)
  assert.ok(artifact.code.includes('how does google work?'), 'custom code should be preserved')
  assert.equal(clean, 'Here is your video.')
  const { couldRender, timeline } = renderAllScenes(artifact)
  assert.equal(couldRender.length, 7)
  assert.equal(timeline.totalDuration, 41)
}

// 2. Truncated response (missing closing fence and </canvas>) that matches the reported
//    broken output still recovers all scenes and falls back to valid render code.
{
  const truncatedCode = VALID_CODE.slice(0, VALID_CODE.indexOf('} else if (api.sceneIndex === 5)'))
  const reply = `Here is your video.\n<canvas type="video">\n${JSON.stringify(META)}\n\`\`\`js\n${truncatedCode}`
  const { reply: clean, artifact } = extractCanvasArtifact(reply)
  assert.ok(artifact, 'truncated artifact should still be recovered')
  assert.equal(artifact.scenes.length, 7)
  assert.equal(clean, 'Here is your video.')
  assert.ok(!artifact.code.includes('best pizza in town') || artifact.code.includes('SCENES'))
  const { couldRender } = renderAllScenes(artifact)
  assert.equal(couldRender.length, 7)
}

// 3. Mangled/truncated code (syntax error) falls back instead of leaving a dead video.
{
  const reply = `<canvas type="video">${JSON.stringify(META)}\`\`\`js\napi.clear();\napi.text(P\${i+1}, 200, 200);\n</canvas>`
  const { artifact } = extractCanvasArtifact(reply)
  assert.ok(artifact)
  assert.ok(artifact.code.includes('SCENES'))
  renderAllScenes(artifact)
}

// 4. Comments/captions/strings mentioning browser APIs and local `location` variable
//    are allowed; real browser API access is still blocked.
{
  const safeCode = `
// document.location should only be a comment
const location = "search results page";
api.clear();
api.text("the document. and window. text", 640, 300, { size: 20, color: "#fff", align: "center" });
api.text(location, 640, 360, { size: 20, color: "#fff", align: "center" });
`
  const ok = compileVideoRenderer(safeCode)
  assert.equal(ok.error, null, ok.error)
  const ctx = mockCtx()
  const timing = resolveSceneAtTime(buildSceneTimeline([{ title: 't', duration: 5 }]), 1)
  assert.equal(renderVideoFrame({ ctx, compiledFn: ok.fn, timing, themeKey: 'midnight' }), null)

  const bad = compileVideoRenderer('window.alert("x")')
  assert.ok(bad.error && bad.error.includes('Blocked unsafe'))
  const bad2 = compileVideoRenderer('const f = fetch("https://example.com")')
  assert.ok(bad2.error && bad2.error.includes('Blocked unsafe'))
  const bad3 = compileVideoRenderer('const x = `${window.location}`')
  assert.ok(bad3.error && bad3.error.includes('Blocked unsafe'))
}

// 5. Entry point aliases work, and grid rejects invalid step without hanging.
{
  const alias = compileVideoRenderer(`
    const location = "x";
    function renderFrame(ctx, api) {
      api.grid(0, 0.05);
      ctx.fillText(location, 10, 10);
    }
  `)
  assert.equal(alias.error, null, alias.error)
  const ctx = mockCtx()
  const timing = resolveSceneAtTime(buildSceneTimeline([{ title: 't', duration: 5 }]), 1)
  assert.equal(renderVideoFrame({ ctx, compiledFn: alias.fn, timing, themeKey: 'midnight' }), null)
  assert.ok(ctx.calls.fillText >= 1)

  // Also ensure the core fallback code compiles for arbitrary scene shapes.
  const fb = compileVideoRenderer(buildFallbackVideoCode('X', [{ title: 'A', caption: 'B', duration: 5 }]))
  assert.equal(fb.error, null, fb.error)
}

console.log('video-render-check: all checks passed')
