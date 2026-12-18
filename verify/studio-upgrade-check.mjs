import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { extractCanvasArtifact } from '../shared/companion.js'
import {
  buildSceneTimeline,
  compileVideoRenderer,
  renderVideoFrame,
  resolveSceneAtTime,
} from '../src/lib/videoRuntimeCore.js'
import { AUDIO_PRESETS, SFX_CUE_TYPES, VideoAudioEngine } from '../src/lib/videoAudio.js'

function mockCtx() {
  const grad = { addColorStop() {} }
  return {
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
    stroke() {},
    fill() {},
    fillRect() {},
    fillText() {},
    setLineDash() {},
    translate() {},
    rotate() {},
    scale() {},
    measureText(s) {
      return { width: String(s).length * 8 }
    },
    createRadialGradient() {
      return grad
    },
  }
}

// 1. Audio presets & engine checks
assert.ok(AUDIO_PRESETS.some((p) => p.id === 'warm-pad'))
assert.ok(SFX_CUE_TYPES.includes('whoosh') && SFX_CUE_TYPES.includes('resolve'))
const engine = new VideoAudioEngine()
engine.setConfig({ musicPreset: 'study-pulse', sfxEnabled: true, muted: false })
assert.equal(engine.musicPreset, 'study-pulse')

// 2. Upgraded Video primitives & SFX callback checks
{
  const sfxFired = []
  const code = `
    api.clear();
    api.camera({ zoom: 1.02 }, () => {
      api.layer({ alpha: 0.95 }, () => {
        api.title("Binary Search", "Halving sorted ranges", 1, { kickerText: "Scene 1", serif: true });
        api.kineticText("Check the middle element first", 640, 180, { progress: 0.9 });
        api.arrayRow([3, 8, 12, 19, 24, 31], 280, 260, { activeIndex: 3, lowIndex: 0, highIndex: 5, progress: 1 });
        api.timelineTrack(["Bounds", "Midpoint", "Result"], 260, 420, 760, { activeIndex: 1, progress: 1 });
        api.callout("Why it is fast", "Each comparison discards half of the remaining array.", 200, 500, 880, 120, { progress: 1 });
        api.counter(0, 20, 1140, 200, { suffix: " steps", progress: 1 });
        api.codeBlock(["let lo = 0, hi = arr.length - 1;", "const mid = (lo + hi) >> 1;"], 200, 500, 400, 120, { highlightLine: 1 });
        api.wave(null, 820, 500, 260, 100, { progress: 1 });
        api.captionBar("Divide the range in half every turn.");
        api.sfx("chime", "mid-check");
      });
    });
  `
  const compiled = compileVideoRenderer(code)
  assert.equal(compiled.error, null, compiled.error)
  const timeline = buildSceneTimeline([{ id: 's1', title: 'Bounds', duration: 5, caption: 'Test' }])
  const timing = resolveSceneAtTime(timeline, 2)
  const err = renderVideoFrame({
    ctx: mockCtx(),
    compiledFn: compiled.fn,
    timing,
    themeKey: 'midnight',
    fps: 30,
    onSfx: (type, key) => sfxFired.push({ type, key }),
  })
  assert.equal(err, null, err)
  assert.deepEqual(sfxFired, [{ type: 'chime', key: 's1:mid-check' }])
}

// 3. Smart presentation extraction checks
{
  const deckReply = `Here is your smart presentation.\n<canvas type="presentation">${JSON.stringify({
    title: 'Cellular Respiration',
    theme: 'midnight',
    slides: [
      { layout: 'title', kicker: 'Bio 101', title: 'Cellular Respiration', subtitle: 'How cells harvest ATP', bullets: ['Glycolysis', 'Krebs cycle'] },
      { layout: 'metrics', title: 'ATP Yield', metrics: [{ value: '30-32', label: 'Aerobic ATP' }, { value: '2', label: 'Fermentation ATP' }], bullets: [] },
      { layout: 'compare', title: 'Pathways', compare: { left: { heading: 'Aerobic', points: ['Requires O2'] }, right: { heading: 'Anaerobic', points: ['No O2'] } }, bullets: [] },
      { layout: 'timeline', title: 'Stages', steps: [{ label: 'Glycolysis', detail: 'Cytosol' }, { label: 'ETC', detail: 'Inner membrane' }], bullets: [] },
    ],
  })}</canvas>`

  const { artifact } = extractCanvasArtifact(deckReply)
  assert.ok(artifact)
  assert.equal(artifact.type, 'presentation')
  assert.equal(artifact.slides.length, 4)
  assert.equal(artifact.slides[1].layout, 'metrics')
  assert.equal(artifact.slides[1].metrics[0].value, '30-32')
  assert.equal(artifact.slides[2].compare.left.heading, 'Aerobic')
  assert.equal(artifact.slides[3].steps.length, 2)
}

// 4. videoToHtml includes VideoAudioEngine + Google Fonts
{
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
  try {
    const mod = await server.ssrLoadModule('/src/lib/videoRuntime.js')
    const html = mod.videoToHtml({
      title: 'Binary Search',
      theme: 'midnight',
      audio: { music: 'warm-pad', sfx: true },
      scenes: [{ id: 's1', title: 'Bounds', duration: 5, caption: 'Sorted array' }],
      code: 'api.clear(); api.kineticText("Hello", 640, 360, { progress: 1 });',
    })
    assert.ok(html.includes('class VideoAudioEngine'), 'standalone HTML should bundle audio engine')
    assert.ok(html.includes('Newsreader'), 'standalone HTML should include editorial typography')
    const script = html.match(/<script>([\s\S]*?)<\/script>/)[1]
    new Function(script)
  } finally {
    await server.close()
  }
}

console.log('STUDIO_UPGRADE_PASSED')
