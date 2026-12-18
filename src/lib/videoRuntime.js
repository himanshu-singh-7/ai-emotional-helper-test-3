import rawRuntimeSource from './videoRuntimeCore.js?raw'
import rawAudioSource from './videoAudio.js?raw'

export * from './videoRuntimeCore.js'

const stripExports = (src) =>
  src.replace(/^\s*export\s+(?=(?:async\s+)?(?:function|const|let|var|class)\b)/gm, '')

const standaloneRuntimeSource = stripExports(rawRuntimeSource)
const standaloneAudioSource = stripExports(rawAudioSource)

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
    fps: artifact?.fps === 60 ? 60 : 30,
    audio: artifact?.audio || { music: 'warm-pad', sfx: true },
    scenes: artifact?.scenes || [],
    images: artifact?.images || [],
    code: artifact?.code || '',
  }).replace(/<\/script/gi, '<\\/script')

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${esc(artifact?.title || 'Explainer Video')}</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Newsreader:opsz,wght@6..72,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
<style>
  * { box-sizing: border-box; }
  body { margin:0; font-family: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif; background:#080b12; color:#edf2fb; min-height:100vh; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:24px; }
  .wrap { width:100%; max-width:980px; }
  .head { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:14px; }
  h1 { margin:0; font-size:20px; font-weight:600; letter-spacing:-0.015em; }
  .spec { font-family:"JetBrains Mono", monospace; font-size:12px; color:#94a3b8; }
  .stage { position:relative; border-radius:14px; overflow:hidden; border:1px solid rgba(255,255,255,.12); background:#0b101b; box-shadow:0 24px 60px rgba(0,0,0,.55); }
  canvas { display:block; width:100%; height:auto; aspect-ratio:16/9; }
  .controls { display:flex; flex-wrap:wrap; align-items:center; gap:10px; margin-top:12px; padding:10px 12px; border-radius:12px; background:rgba(255,255,255,.04); border:1px solid rgba(255,255,255,.08); }
  button { background:#2563eb; color:#fff; border:none; border-radius:8px; padding:7px 14px; font-family:inherit; font-size:13px; font-weight:600; cursor:pointer; }
  button.ghost { background:rgba(255,255,255,.08); color:#e2e8f0; border:1px solid rgba(255,255,255,.12); font-weight:500; }
  button.ghost[data-active="true"] { background:rgba(96,165,250,.2); border-color:rgba(96,165,250,.5); color:#93c5fd; }
  input[type=range] { flex:1; min-width:140px; accent-color:#60a5fa; }
  .scenes { display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; }
  .chip { background:rgba(255,255,255,.05); color:#94a3b8; border:1px solid rgba(255,255,255,.09); border-radius:6px; padding:5px 10px; font-size:12px; cursor:pointer; }
  .chip.active { background:rgba(96,165,250,.18); color:#f1f5f9; border-color:rgba(96,165,250,.5); }
  .caption { margin-top:12px; padding:12px 16px; border-radius:10px; background:rgba(255,255,255,.04); border:1px solid rgba(255,255,255,.08); font-size:14px; line-height:1.55; min-height:48px; color:#cbd5e1; }
</style>
</head>
<body>
<div class="wrap">
  <div class="head">
    <h1>${esc(artifact?.title || 'Explainer Video')}</h1>
    <span class="spec">1280×720 · ${artifact?.fps === 60 ? 60 : 30}fps</span>
  </div>
  <div class="stage"><canvas id="c" width="1280" height="720"></canvas></div>
  <div class="controls">
    <button id="playBtn">Play</button>
    <button id="soundBtn" class="ghost" data-active="false">Sound: Off</button>
    <input id="scrub" type="range" min="0" max="1000" value="0" />
    <span id="timeLabel" style="font-family:'JetBrains Mono',monospace;font-size:12px;color:#94a3b8;">0:00</span>
  </div>
  <div class="scenes" id="scenes"></div>
  <div class="caption" id="cap"></div>
</div>
<script>
const ARTIFACT = ${safeData};
${standaloneRuntimeSource}
${standaloneAudioSource}
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const timeline = buildSceneTimeline(ARTIFACT.scenes);
const primaryCompiled = compileVideoRenderer(ARTIFACT.code);
const compiled = primaryCompiled.fn
  ? primaryCompiled
  : compileVideoRenderer(buildFallbackVideoCode(ARTIFACT.title, timeline.scenes));
const audio = new VideoAudioEngine();
audio.setConfig({
  musicPreset: ARTIFACT.audio?.music || 'warm-pad',
  sfxEnabled: ARTIFACT.audio?.sfx !== false,
  muted: true,
});
let playing = false, soundOn = false, curTime = 0, lastTs = performance.now();
const playBtn = document.getElementById('playBtn');
const soundBtn = document.getElementById('soundBtn');
const scrub = document.getElementById('scrub');
const timeLabel = document.getElementById('timeLabel');
const cap = document.getElementById('cap');
const scenesEl = document.getElementById('scenes');

timeline.scenes.forEach((sc, idx) => {
  const b = document.createElement('button');
  b.className = 'chip';
  b.textContent = (idx + 1) + '. ' + sc.title;
  b.onclick = () => { curTime = sc.start; audio.resetCues(); };
  scenesEl.appendChild(b);
});

playBtn.onclick = () => {
  playing = !playing;
  playBtn.textContent = playing ? 'Pause' : 'Play';
  if (playing && curTime >= timeline.totalDuration) { curTime = 0; audio.resetCues(); }
  if (playing && soundOn) audio.start(); else audio.stop();
};
soundBtn.onclick = () => {
  soundOn = !soundOn;
  soundBtn.dataset.active = String(soundOn);
  soundBtn.textContent = soundOn ? 'Sound: On' : 'Sound: Off';
  audio.setConfig({ muted: !soundOn });
  if (soundOn && playing) audio.start(); else if (!soundOn) audio.stop();
};
scrub.oninput = () => { curTime = (Number(scrub.value) / 1000) * timeline.totalDuration; audio.resetCues(); };
function fmt(s) { const m = Math.floor(s / 60), sec = Math.floor(s % 60); return m + ':' + String(sec).padStart(2, '0'); }
function loop(now) {
  const dt = Math.min(0.1, (now - lastTs) / 1000);
  lastTs = now;
  if (playing) {
    curTime += dt;
    if (curTime >= timeline.totalDuration) { curTime = timeline.totalDuration; playing = false; playBtn.textContent = 'Play'; audio.stop(); }
  }
  const timing = resolveSceneAtTime(timeline, curTime);
  if (playing && soundOn) audio.onSceneChange(timing.sceneIndex, timeline.scenes.length);
  if (compiled.fn) renderVideoFrame({
    ctx, compiledFn: compiled.fn, timing, themeKey: ARTIFACT.theme, subject: ARTIFACT.subject, images: ARTIFACT.images || [], fps: ARTIFACT.fps || 30,
    onSfx: (type, key) => { if (playing && soundOn) audio.playSfx(type, key); },
  });
  scrub.value = String(Math.round((curTime / (timeline.totalDuration || 1)) * 1000));
  timeLabel.textContent = fmt(curTime) + ' / ' + fmt(timeline.totalDuration);
  cap.textContent = timing.scene.caption || timing.scene.title;
  Array.from(scenesEl.children).forEach((el, idx) => el.classList.toggle('active', idx === timing.sceneIndex));
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
</script>
</body>
</html>`
}
