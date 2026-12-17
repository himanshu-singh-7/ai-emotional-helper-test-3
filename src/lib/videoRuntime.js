import rawRuntimeSource from './videoRuntimeCore.js?raw'

export * from './videoRuntimeCore.js'

const standaloneRuntimeSource = rawRuntimeSource.replace(
  /^\s*export\s+(?=(?:async\s+)?(?:function|const|let|var|class)\b)/gm,
  ''
)

export function videoToHtml(artifact) {
  const esc = (s = '') =>
    String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')

  const safeData = JSON.stringify({
    title: artifact?.title || 'Programmatic Video',
    subject: artifact?.subject || '',
    theme: artifact?.theme || 'midnight',
    scenes: artifact?.scenes || [],
    code: artifact?.code || '',
  }).replace(/<\/script/gi, '<\\/script')

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${esc(artifact?.title || 'Explainer Video')}</title>
<style>
  * { box-sizing: border-box; }
  body { margin:0; font-family: system-ui, -apple-system, sans-serif; background:#090d16; color:#edf2fb; min-height:100vh; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:24px; }
  .wrap { width:100%; max-width:960px; }
  h1 { margin:0 0 14px; font-size:20px; font-weight:600; }
  .stage { position:relative; border-radius:14px; overflow:hidden; border:1px solid rgba(255,255,255,.14); background:#0b101b; }
  canvas { display:block; width:100%; height:auto; aspect-ratio:16/9; }
  .controls { display:flex; align-items:center; gap:12px; margin-top:12px; }
  button { background:#3b82f6; color:#fff; border:none; border-radius:8px; padding:8px 14px; font-weight:600; cursor:pointer; }
  input[type=range] { flex:1; }
  .caption { margin-top:12px; padding:12px 16px; border-radius:10px; background:rgba(255,255,255,.05); border:1px solid rgba(255,255,255,.09); font-size:15px; line-height:1.5; min-height:52px; }
</style>
</head>
<body>
<div class="wrap">
  <h1>${esc(artifact?.title || 'Explainer Video')}</h1>
  <div class="stage"><canvas id="c" width="1280" height="720"></canvas></div>
  <div class="controls">
    <button id="playBtn">Pause</button>
    <input id="scrub" type="range" min="0" max="1000" value="0" />
    <span id="timeLabel" style="font-family:monospace;font-size:13px;">0:00</span>
  </div>
  <div class="caption" id="cap"></div>
</div>
<script>
const ARTIFACT = ${safeData};
${standaloneRuntimeSource}
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const timeline = buildSceneTimeline(ARTIFACT.scenes);
const primaryCompiled = compileVideoRenderer(ARTIFACT.code);
const compiled = primaryCompiled.fn
  ? primaryCompiled
  : compileVideoRenderer(buildFallbackVideoCode(ARTIFACT.title, timeline.scenes));
let playing = true, curTime = 0, lastTs = performance.now();
const playBtn = document.getElementById('playBtn');
const scrub = document.getElementById('scrub');
const timeLabel = document.getElementById('timeLabel');
const cap = document.getElementById('cap');
playBtn.onclick = () => { playing = !playing; playBtn.textContent = playing ? 'Pause' : 'Play'; if (curTime >= timeline.totalDuration) curTime = 0; };
scrub.oninput = () => { curTime = (Number(scrub.value) / 1000) * timeline.totalDuration; };
function fmt(s) { const m = Math.floor(s / 60), sec = Math.floor(s % 60); return m + ':' + String(sec).padStart(2, '0'); }
function loop(now) {
  const dt = Math.min(0.1, (now - lastTs) / 1000);
  lastTs = now;
  if (playing) {
    curTime += dt;
    if (curTime >= timeline.totalDuration) { curTime = timeline.totalDuration; playing = false; playBtn.textContent = 'Play'; }
  }
  const timing = resolveSceneAtTime(timeline, curTime);
  if (compiled.fn) renderVideoFrame({ ctx, compiledFn: compiled.fn, timing, themeKey: ARTIFACT.theme, subject: ARTIFACT.subject });
  scrub.value = String(Math.round((curTime / (timeline.totalDuration || 1)) * 1000));
  timeLabel.textContent = fmt(curTime) + ' / ' + fmt(timeline.totalDuration);
  cap.textContent = timing.scene.caption || timing.scene.title;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
</script>
</body>
</html>`
}
