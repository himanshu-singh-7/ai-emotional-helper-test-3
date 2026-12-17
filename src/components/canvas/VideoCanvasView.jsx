import React from 'react'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Film,
  Loader2,
  Maximize2,
  MessageSquarePlus,
  Pause,
  Play,
  RotateCcw,
  SplitSquareHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useAppStore } from '@/store/useAppStore.ts'
import {
  VIDEO_HEIGHT,
  VIDEO_THEMES,
  VIDEO_WIDTH,
  buildFallbackVideoCode,
  buildSceneTimeline,
  compileVideoRenderer,
  renderVideoFrame,
  resolveSceneAtTime,
} from '@/lib/videoRuntime.js'
import { cn } from '@/lib/utils'

function formatClock(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0))
  const m = Math.floor(s / 60)
  const rem = s % 60
  return `${m}:${String(rem).padStart(2, '0')}`
}

const SPEEDS = [0.5, 1, 1.5, 2]

export function VideoCanvasView({ artifact, onAskOcita }) {
  const activeSessionId = useAppStore((s) => s.activeId)
  const updateArtifact = useAppStore((s) => s.updateArtifact)

  const [themeKey, setThemeKey] = React.useState(artifact?.theme || 'midnight')
  const [viewMode, setViewMode] = React.useState('player') // 'player' | 'split' | 'code'
  const [playing, setPlaying] = React.useState(true)
  const [speed, setSpeed] = React.useState(1)
  const [currentTime, setCurrentTime] = React.useState(0)
  const [voiceOn, setVoiceOn] = React.useState(false)
  const [draftCode, setDraftCode] = React.useState(artifact?.code || '')
  const [activeCode, setActiveCode] = React.useState(artifact?.code || '')
  const [runtimeError, setRuntimeError] = React.useState(null)
  const [copiedCode, setCopiedCode] = React.useState(false)
  const [exportState, setExportState] = React.useState({
    active: false,
    pct: 0,
    remainingSec: 0,
    error: '',
  })

  const canvasRef = React.useRef(null)
  const stageRef = React.useRef(null)
  const playingRef = React.useRef(playing)
  const speedRef = React.useRef(speed)
  const timeRef = React.useRef(currentTime)
  const lastSpokenSceneRef = React.useRef(-1)
  const exportAbortRef = React.useRef(false)
  const exportingRef = React.useRef(false)

  playingRef.current = playing
  speedRef.current = speed

  const timeline = React.useMemo(
    () => buildSceneTimeline(artifact?.scenes || []),
    [artifact?.scenes]
  )

  const compiled = React.useMemo(() => compileVideoRenderer(activeCode), [activeCode])
  const fallbackCode = React.useMemo(
    () => buildFallbackVideoCode(artifact?.title || 'Explainer Video', timeline.scenes),
    [artifact?.title, timeline.scenes]
  )
  const fallbackCompiled = React.useMemo(
    () => (compiled.fn ? { fn: null, error: null } : compileVideoRenderer(fallbackCode)),
    [compiled.fn, fallbackCode]
  )
  const activeCompiled = compiled.fn ? compiled : fallbackCompiled
  const usingFallback = !compiled.fn && Boolean(fallbackCompiled.fn)
  const codeError = compiled.fn ? null : compiled.error

  // Reset when switching to a different video artifact
  React.useEffect(() => {
    setThemeKey(artifact?.theme || 'midnight')
    setDraftCode(artifact?.code || '')
    setActiveCode(artifact?.code || '')
    setRuntimeError(null)
    timeRef.current = 0
    setCurrentTime(0)
    setPlaying(true)
    lastSpokenSceneRef.current = -1
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
  }, [artifact?.id])

  // Draw current frame whenever compiled function / theme / timeline changes
  const paintAt = React.useCallback(
    (tVal) => {
      const canvas = canvasRef.current
      if (!canvas || !activeCompiled.fn) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const timing = resolveSceneAtTime(timeline, tVal)
      const err = renderVideoFrame({
        ctx,
        compiledFn: activeCompiled.fn,
        timing,
        themeKey,
        subject: artifact?.subject || artifact?.title || '',
      })
      setRuntimeError((prev) => (prev === err ? prev : err))
    },
    [activeCompiled.fn, timeline, themeKey, artifact?.subject, artifact?.title]
  )

  // Animation loop
  React.useEffect(() => {
    if (!activeCompiled.fn) {
      setRuntimeError(activeCompiled.error)
      return
    }
    setRuntimeError(null)
    if (viewMode === 'code') return

    let rafId = 0
    let lastTs = performance.now()
    let lastUiSync = 0

    const tick = (now) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000)
      lastTs = now

      if (playingRef.current && !exportState.active) {
        let nextT = timeRef.current + dt * speedRef.current
        if (nextT >= timeline.totalDuration) {
          nextT = timeline.totalDuration
          playingRef.current = false
          setPlaying(false)
        }
        timeRef.current = nextT
      }

      if (!exportingRef.current) paintAt(timeRef.current)

      if (now - lastUiSync >= 50 || !playingRef.current) {
        lastUiSync = now
        setCurrentTime(timeRef.current)
      }

      rafId = requestAnimationFrame(tick)
    }

    paintAt(timeRef.current)
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [activeCompiled.fn, activeCompiled.error, paintAt, timeline.totalDuration, exportState.active, viewMode])

  const timing = React.useMemo(
    () => resolveSceneAtTime(timeline, currentTime),
    [timeline, currentTime]
  )

  // Optional Web Speech API narration synced to scene changes
  React.useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    if (!voiceOn || !playing) {
      window.speechSynthesis.cancel()
      if (!voiceOn) lastSpokenSceneRef.current = -1
      return
    }
    if (lastSpokenSceneRef.current !== timing.sceneIndex) {
      lastSpokenSceneRef.current = timing.sceneIndex
      const text = timing.scene?.caption || timing.scene?.title || ''
      if (text) {
        window.speechSynthesis.cancel()
        const utter = new SpeechSynthesisUtterance(text)
        utter.rate = Math.min(1.5, Math.max(0.75, speed))
        window.speechSynthesis.speak(utter)
      }
    }
  }, [voiceOn, playing, timing.sceneIndex, timing.scene?.caption, timing.scene?.title, speed])

  React.useEffect(() => {
    return () => {
      exportAbortRef.current = true
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  const seekTo = React.useCallback(
    (tSeconds) => {
      const clamped = Math.max(0, Math.min(timeline.totalDuration, tSeconds))
      timeRef.current = clamped
      setCurrentTime(clamped)
      lastSpokenSceneRef.current = -1
      paintAt(clamped)
    },
    [timeline.totalDuration, paintAt]
  )

  const togglePlay = React.useCallback(() => {
    if (playingRef.current) {
      setPlaying(false)
    } else {
      if (timeRef.current >= timeline.totalDuration - 0.05) {
        timeRef.current = 0
        setCurrentTime(0)
        lastSpokenSceneRef.current = -1
      }
      setPlaying(true)
    }
  }, [timeline.totalDuration])

  const jumpScene = React.useCallback(
    (delta) => {
      const targetIdx = Math.max(
        0,
        Math.min(timeline.scenes.length - 1, timing.sceneIndex + delta)
      )
      const target = timeline.scenes[targetIdx]
      if (target) seekTo(target.start)
    },
    [timeline.scenes, timing.sceneIndex, seekTo]
  )

  const applyEditedCode = () => {
    setActiveCode(draftCode)
    if (activeSessionId && artifact?.id) {
      updateArtifact(activeSessionId, artifact.id, {
        ...artifact,
        theme: themeKey,
        code: draftCode,
      })
    }
    if (timeRef.current >= timeline.totalDuration) {
      seekTo(0)
    }
    setPlaying(true)
  }

  const resetCode = () => {
    const original = artifact?.code || ''
    setDraftCode(original)
    setActiveCode(original)
    setRuntimeError(null)
  }

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(draftCode)
      setCopiedCode(true)
      setTimeout(() => setCopiedCode(false), 1500)
    } catch {
      /* ignore */
    }
  }

  const toggleFullscreen = async () => {
    const el = stageRef.current
    if (!el) return
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else if (el.requestFullscreen) {
        await el.requestFullscreen()
      }
    } catch {
      /* ignore */
    }
  }

  const exportWebmVideo = async () => {
    const canvas = canvasRef.current
    if (!canvas || !activeCompiled.fn) return
    if (typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      setExportState({
        active: false,
        pct: 0,
        remainingSec: 0,
        error: 'WebM recording is not supported in this browser. Use Download HTML instead.',
      })
      return
    }

    exportAbortRef.current = false
    playingRef.current = false
    setPlaying(false)
    exportingRef.current = true
    const fps = 30
    const mimeCandidates = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ]
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm'

    const stream = canvas.captureStream(fps)
    const chunks = []
    let recorder
    try {
      recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3_500_000 })
    } catch {
      recorder = new MediaRecorder(stream)
    }

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data)
    }

    const donePromise = new Promise((resolve) => {
      recorder.onstop = resolve
    })

    setExportState({
      active: true,
      pct: 0,
      remainingSec: Math.ceil(timeline.totalDuration),
      error: '',
    })
    recorder.start(200)

    const total = timeline.totalDuration
    const stepMs = 1000 / fps
    let t = 0
    while (t <= total && !exportAbortRef.current) {
      timeRef.current = t
      setCurrentTime(t)
      paintAt(t)
      setExportState({
        active: true,
        pct: Math.min(99, Math.round((t / (total || 1)) * 100)),
        remainingSec: Math.max(0, Math.ceil(total - t)),
        error: '',
      })
      await new Promise((r) => setTimeout(r, stepMs))
      t += 1 / fps
    }

    recorder.stop()
    await donePromise
    stream.getTracks().forEach((tr) => tr.stop())
    exportingRef.current = false

    if (!exportAbortRef.current && chunks.length > 0) {
      const blob = new Blob(chunks, { type: mimeType })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const slug = (artifact?.title || 'explainer-video')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 40)
      a.href = url
      a.download = `${slug || 'explainer-video'}.webm`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }

    setExportState({ active: false, pct: 0, remainingSec: 0, error: '' })
  }

  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window
  const hasUnsavedCode = draftCode !== activeCode

  return (
    <div
      className="flex h-full flex-col outline-none"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return
        if (e.key === ' ') {
          e.preventDefault()
          togglePlay()
        } else if (e.key === 'ArrowLeft') {
          jumpScene(-1)
        } else if (e.key === 'ArrowRight') {
          jumpScene(1)
        }
      }}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[hsl(var(--ink))]/[0.08] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[0.75rem] tabular-nums text-soft">
            Scene {timing.sceneIndex + 1} / {timeline.scenes.length}
          </span>
          <div
            className="inline-flex items-center gap-1.5 rounded-md border border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--surface-2))] px-2 py-1"
            aria-label="Video palette"
          >
            <span className="hidden text-[0.6875rem] font-medium text-muted-ink sm:inline">
              Theme
            </span>
            {Object.entries(VIDEO_THEMES).map(([key, t]) => (
              <button
                key={key}
                type="button"
                onClick={() => setThemeKey(key)}
                title={t.label}
                aria-label={`${t.label} video theme`}
                className={cn(
                  'h-3.5 w-3.5 rounded-full border transition-transform',
                  themeKey === key
                    ? 'scale-110 border-[hsl(var(--ink))] ring-2 ring-[hsl(var(--accent))]/45'
                    : 'border-transparent opacity-80 hover:opacity-100'
                )}
                style={{ backgroundColor: t.dot }}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <div className="inline-flex rounded-md border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--surface-2))] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('player')}
              className={cn(
                'inline-flex h-6 items-center gap-1 rounded px-2 text-[0.75rem] transition-colors',
                viewMode === 'player'
                  ? 'bg-[hsl(var(--card))] font-medium text-ink shadow-sm'
                  : 'text-soft hover:text-ink'
              )}
            >
              <Play className="h-3 w-3" />
              <span>Player</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('split')}
              className={cn(
                'hidden h-6 items-center gap-1 rounded px-2 text-[0.75rem] transition-colors sm:inline-flex',
                viewMode === 'split'
                  ? 'bg-[hsl(var(--card))] font-medium text-ink shadow-sm'
                  : 'text-soft hover:text-ink'
              )}
            >
              <SplitSquareHorizontal className="h-3 w-3" />
              <span>Split</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('code')}
              className={cn(
                'inline-flex h-6 items-center gap-1 rounded px-2 text-[0.75rem] transition-colors',
                viewMode === 'code'
                  ? 'bg-[hsl(var(--card))] font-medium text-ink shadow-sm'
                  : 'text-soft hover:text-ink'
              )}
            >
              <Code2 className="h-3 w-3" />
              <span>Code</span>
            </button>
          </div>

          {speechSupported && (
            <button
              type="button"
              onClick={() => setVoiceOn((v) => !v)}
              data-active={voiceOn}
              title={voiceOn ? 'Mute narration voice' : 'Speak scene captions'}
              aria-label={voiceOn ? 'Mute narration voice' : 'Speak scene captions'}
              className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[0.75rem] text-soft transition-colors hover:bg-[hsl(var(--ink))]/[0.06] hover:text-ink data-[active=true]:bg-[hsl(var(--accent))]/15 data-[active=true]:text-[hsl(var(--accent))]"
            >
              {voiceOn ? (
                <Volume2 className="h-3.5 w-3.5" strokeWidth={1.6} />
              ) : (
                <VolumeX className="h-3.5 w-3.5" strokeWidth={1.6} />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={
              exportState.active
                ? () => {
                    exportAbortRef.current = true
                  }
                : exportWebmVideo
            }
            disabled={Boolean(runtimeError)}
            title={
              exportState.active
                ? 'Click to cancel WebM export'
                : 'Render and download WebM video'
            }
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] px-2 text-[0.75rem] font-medium text-ink transition-colors hover:bg-[hsl(var(--surface-2))] disabled:opacity-45"
          >
            {exportState.active ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin text-[hsl(var(--accent))]" />
                <span className="font-mono tabular-nums">
                  {exportState.pct}% · {formatClock(exportState.remainingSec)}
                </span>
              </>
            ) : (
              <>
                <Film className="h-3.5 w-3.5 text-[hsl(var(--accent))]" strokeWidth={1.6} />
                <span>Export .webm</span>
              </>
            )}
          </button>

        </div>
      </div>

      {/* Main Content */}
      <div className="overlay-scroll flex-1 overflow-y-auto p-4 md:p-5">
        <div className={cn('flex flex-col gap-4', viewMode === 'split' && 'h-full')}>
          {/* Player Section */}
          {viewMode !== 'code' && (
            <div className="space-y-3">
              <div
                ref={stageRef}
                className="relative overflow-hidden rounded-xl border border-[hsl(var(--ink))]/[0.12] bg-[#090d16] shadow-lift"
              >
                <canvas
                  ref={canvasRef}
                  width={VIDEO_WIDTH}
                  height={VIDEO_HEIGHT}
                  onClick={togglePlay}
                  className="block aspect-video w-full cursor-pointer"
                />

                {!playing && !runtimeError && !exportState.active && (
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label="Play video"
                    className="absolute inset-0 flex items-center justify-center bg-black/20 transition-opacity hover:bg-black/30"
                  >
                    <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-black/65 text-white shadow-lg backdrop-blur-sm">
                      <Play className="ml-0.5 h-5 w-5" fill="currentColor" />
                    </span>
                  </button>
                )}

                {usingFallback && codeError && !runtimeError && (
                  <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex items-center justify-between gap-2 rounded-lg border border-amber-300/30 bg-black/70 px-3 py-2 text-[0.72rem] text-amber-100 backdrop-blur-sm">
                    <span className="truncate">
                      Original code error — playing auto-generated scene fallback.
                    </span>
                    <button
                      type="button"
                      onClick={() => setViewMode('code')}
                      className="pointer-events-auto shrink-0 rounded bg-white/15 px-2 py-1 font-medium hover:bg-white/25"
                    >
                      View Code
                    </button>
                  </div>
                )}

                {runtimeError && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 p-5 text-center text-white">
                    <p className="text-[0.875rem] font-semibold text-rose-300">
                      Video code hit an error
                    </p>
                    <p className="mt-1.5 max-w-md font-mono text-[0.75rem] text-slate-300">
                      {runtimeError}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setViewMode('code')}
                        className="rounded-md bg-white/15 px-3 py-1.5 text-[0.75rem] font-medium hover:bg-white/25"
                      >
                        Edit Code
                      </button>
                      <button
                        type="button"
                        onClick={resetCode}
                        className="rounded-md border border-white/20 px-3 py-1.5 text-[0.75rem] font-medium hover:bg-white/10"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {exportState.error && (
                <p className="rounded-lg border border-[hsl(var(--danger))]/30 bg-[hsl(var(--danger))]/10 px-3 py-2 text-[0.75rem] text-ink">
                  {exportState.error}
                </p>
              )}

              {/* Transport & Timeline */}
              <div className="rounded-xl border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))] px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={playing ? 'Pause' : 'Play'}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))] transition-opacity hover:opacity-90"
                  >
                    {playing ? (
                      <Pause className="h-3.5 w-3.5" fill="currentColor" />
                    ) : (
                      <Play className="ml-0.5 h-3.5 w-3.5" fill="currentColor" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      seekTo(0)
                      setPlaying(true)
                    }}
                    title="Restart"
                    aria-label="Restart"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-soft transition-colors hover:bg-[hsl(var(--ink))]/[0.06] hover:text-ink"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>

                  {/* Segmented Scrub Bar */}
                  <div className="relative flex flex-1 items-center">
                    <input
                      type="range"
                      min={0}
                      max={timeline.totalDuration}
                      step={0.05}
                      value={currentTime}
                      onChange={(e) => seekTo(Number(e.target.value))}
                      aria-label="Video timeline"
                      className="h-1.5 w-full cursor-pointer accent-[hsl(var(--accent))]"
                    />
                  </div>

                  <span className="shrink-0 font-mono text-[0.75rem] tabular-nums text-soft">
                    {formatClock(currentTime)} / {formatClock(timeline.totalDuration)}
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      const idx = SPEEDS.indexOf(speed)
                      setSpeed(SPEEDS[(idx + 1) % SPEEDS.length])
                    }}
                    title="Playback speed"
                    className="shrink-0 rounded border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] px-1.5 py-0.5 font-mono text-[0.6875rem] font-medium text-ink hover:bg-[hsl(var(--ink))]/[0.06]"
                  >
                    {speed}x
                  </button>
                </div>

                {/* Scene Jump Pills */}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {timeline.scenes.map((sc, i) => {
                    const active = i === timing.sceneIndex
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => seekTo(sc.start)}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[0.75rem] transition-colors',
                          active
                            ? 'border-[hsl(var(--accent))]/45 bg-[hsl(var(--accent))]/12 font-medium text-ink'
                            : 'border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--card))] text-soft hover:text-ink'
                        )}
                      >
                        <span className="font-mono text-[0.6875rem] text-muted-ink">{i + 1}</span>
                        <span className="max-w-[150px] truncate">{sc.title}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Synchronized Caption + Scene Outline */}
              {(timing.scene?.caption || timing.scene?.title) && (
                <div className="rounded-xl border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[0.75rem] font-medium text-soft">
                      Scene {timing.sceneIndex + 1}: {timing.scene.title}
                    </p>
                    <span className="font-mono text-[0.75rem] tabular-nums text-muted-ink">
                      {timing.scene.duration}s
                    </span>
                  </div>
                  {timing.scene.caption && (
                    <p className="mt-1 text-[0.875rem] leading-relaxed text-ink">
                      {timing.scene.caption}
                    </p>
                  )}
                </div>
              )}

              {timeline.scenes.length > 1 && (
                <div className="rounded-xl border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--card))] px-2.5 py-2.5">
                  <p className="px-1.5 pb-1.5 text-[0.72rem] font-medium text-muted-ink">
                    Scenes outline
                  </p>
                  <div className="space-y-0.5">
                    {timeline.scenes.map((sc, idx) => {
                      const isCurrent = idx === timing.sceneIndex
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => seekTo(sc.start)}
                          className={cn(
                            'flex w-full items-center justify-between gap-3 rounded-md border-l-2 px-2 py-1.5 text-left transition-colors',
                            isCurrent
                              ? 'border-[hsl(var(--accent))] bg-[hsl(var(--accent))]/12 text-ink'
                              : 'border-transparent text-soft hover:bg-[hsl(var(--ink))]/[0.04] hover:text-ink'
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-2 text-[0.78rem]">
                            <span
                              className={cn(
                                'h-1.5 w-1.5 shrink-0 rounded-full',
                                isCurrent ? 'bg-[hsl(var(--accent))]' : 'bg-[hsl(var(--ink))]/20'
                              )}
                              aria-hidden="true"
                            />
                            <span className="w-4 shrink-0 font-mono text-[0.72rem] tabular-nums text-muted-ink">
                              {idx + 1}.
                            </span>
                            <span className={cn('truncate', isCurrent && 'font-medium')}>
                              {sc.title}
                            </span>
                          </span>
                          <span className="shrink-0 font-mono text-[0.72rem] tabular-nums text-muted-ink">
                            {formatClock(sc.start)}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Code Editor Section */}
          {viewMode !== 'player' && (
            <div className="flex min-h-[280px] flex-1 flex-col overflow-hidden rounded-xl border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--surface-2))]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[hsl(var(--ink))]/[0.08] px-3 py-2">
                <div className="flex items-center gap-2">
                  <Code2 className="h-3.5 w-3.5 text-[hsl(var(--accent))]" />
                  <span className="font-mono text-[0.75rem] font-medium text-ink">
                    render(ctx, api)
                  </span>
                  <span className="text-[0.6875rem] text-muted-ink">1280×720 Canvas 2D</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={copyCode}
                    className="inline-flex h-7 items-center gap-1 rounded border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] px-2 text-[0.75rem] text-soft hover:text-ink"
                  >
                    {copiedCode ? (
                      <Check className="h-3 w-3 text-emerald-500" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={resetCode}
                    disabled={draftCode === artifact?.code}
                    className="inline-flex h-7 items-center gap-1 rounded border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] px-2 text-[0.75rem] text-soft hover:text-ink disabled:opacity-40"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={applyEditedCode}
                    className={cn(
                      'inline-flex h-7 items-center gap-1 rounded px-2.5 text-[0.75rem] font-medium transition-opacity',
                      hasUnsavedCode
                        ? 'bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))] hover:opacity-90'
                        : 'border border-[hsl(var(--ink))]/[0.12] bg-[hsl(var(--card))] text-ink hover:bg-[hsl(var(--ink))]/[0.06]'
                    )}
                  >
                    <Play className="h-3 w-3" fill="currentColor" />
                    <span>{hasUnsavedCode ? 'Run & Save' : 'Run'}</span>
                  </button>
                </div>
              </div>
              <textarea
                value={draftCode}
                onChange={(e) => setDraftCode(e.target.value)}
                spellCheck={false}
                aria-label="Programmatic video render code"
                className="overlay-scroll min-h-[260px] w-full flex-1 resize-y bg-[#0b101b] p-3.5 font-mono text-[0.78rem] leading-relaxed text-[#e2e8f0] outline-none"
              />
            </div>
          )}
        </div>
      </div>

      {/* Bottom Navigation */}
      <div className="flex items-center justify-between gap-2 border-t border-[hsl(var(--ink))]/[0.08] px-4 py-2.5">
        <button
          type="button"
          onClick={() =>
            onAskOcita?.(
              `On scene ${timing.sceneIndex + 1} ("${timing.scene.title}") of "${artifact.title}", can you `
            )
          }
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] px-2.5 text-[0.75rem] font-medium text-soft transition-colors hover:text-ink"
        >
          <MessageSquarePlus className="h-3.5 w-3.5" strokeWidth={1.6} />
          <span>Tweak video</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => jumpScene(-1)}
            disabled={timing.sceneIndex === 0}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] px-2.5 text-[0.8125rem] font-medium text-ink transition-colors hover:bg-[hsl(var(--surface-2))] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.6} />
            <span>Prev scene</span>
          </button>
          <button
            type="button"
            onClick={() => jumpScene(1)}
            disabled={timing.sceneIndex >= timeline.scenes.length - 1}
            className="inline-flex h-8 items-center gap-1 rounded-md bg-[hsl(var(--accent))] px-3 text-[0.8125rem] font-medium text-[hsl(var(--accent-foreground))] transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            <span>Next scene</span>
            <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>
      </div>
    </div>
  )
}

export default VideoCanvasView
