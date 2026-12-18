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
  Music2,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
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
  onVideoImageLoaded,
  preloadVideoImages,
  renderVideoFrame,
  resolveSceneAtTime,
} from '@/lib/videoRuntime.js'
import { AUDIO_PRESETS, VideoAudioEngine } from '@/lib/videoAudio.js'
import { cn } from '@/lib/utils'

function formatClock(seconds, showTenths = false) {
  const raw = Math.max(0, Number(seconds) || 0)
  const s = Math.floor(raw)
  const m = Math.floor(s / 60)
  const rem = s % 60
  if (!showTenths) return `${m}:${String(rem).padStart(2, '0')}`
  const tenths = Math.floor((raw - s) * 10)
  return `${m}:${String(rem).padStart(2, '0')}.${tenths}`
}

const SPEEDS = [0.5, 1, 1.5, 2]
const WAVEFORM_BARS = [24, 48, 36, 62, 42, 70, 52, 34, 58, 66, 40, 50, 74, 46, 30, 56, 64, 38, 54, 44, 68, 42, 32, 52]

export function VideoCanvasView({ artifact, onAskOcita }) {
  const activeSessionId = useAppStore((s) => s.activeId)
  const updateArtifact = useAppStore((s) => s.updateArtifact)

  const fps = artifact?.fps === 60 ? 60 : 30
  const [themeKey, setThemeKey] = React.useState(artifact?.theme || 'midnight')
  const [viewMode, setViewMode] = React.useState('studio') // 'studio' | 'split' | 'code'
  const [inspectorOpen, setInspectorOpen] = React.useState(false)
  const [audioMenuOpen, setAudioMenuOpen] = React.useState(false)

  const [playing, setPlaying] = React.useState(true)
  const [speed, setSpeed] = React.useState(1)
  const [currentTime, setCurrentTime] = React.useState(0)

  // Audio state (procedural Web Audio music + SFX + optional Voice narration)
  const [soundEnabled, setSoundEnabled] = React.useState(false)
  const [musicPreset, setMusicPreset] = React.useState(artifact?.audio?.music || 'warm-pad')
  const [musicVolume, setMusicVolume] = React.useState(0.42)
  const [sfxEnabled, setSfxEnabled] = React.useState(artifact?.audio?.sfx !== false)
  const [sfxVolume, setSfxVolume] = React.useState(0.55)
  const [voiceOn, setVoiceOn] = React.useState(false)

  const [draftCode, setDraftCode] = React.useState(artifact?.code || '')
  const [activeCode, setActiveCode] = React.useState(artifact?.code || '')
  const [scenesState, setScenesState] = React.useState(artifact?.scenes || [])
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
  const trackLaneRef = React.useRef(null)
  const audioRef = React.useRef(null)
  const playingRef = React.useRef(playing)
  const speedRef = React.useRef(speed)
  const timeRef = React.useRef(currentTime)
  const soundEnabledRef = React.useRef(soundEnabled)
  const lastSpokenSceneRef = React.useRef(-1)
  const exportAbortRef = React.useRef(false)
  const exportingRef = React.useRef(false)
  const scrubbingRef = React.useRef(false)

  playingRef.current = playing
  speedRef.current = speed
  soundEnabledRef.current = soundEnabled

  if (!audioRef.current && typeof window !== 'undefined') {
    audioRef.current = new VideoAudioEngine()
  }

  const timeline = React.useMemo(() => buildSceneTimeline(scenesState), [scenesState])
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

  // Reset on artifact switch
  React.useEffect(() => {
    setThemeKey(artifact?.theme || 'midnight')
    setDraftCode(artifact?.code || '')
    setActiveCode(artifact?.code || '')
    setScenesState(artifact?.scenes || [])
    setMusicPreset(artifact?.audio?.music || 'warm-pad')
    setSfxEnabled(artifact?.audio?.sfx !== false)
    setRuntimeError(null)
    timeRef.current = 0
    setCurrentTime(0)
    setPlaying(true)
    lastSpokenSceneRef.current = -1
    audioRef.current?.resetCues()
    preloadVideoImages(artifact?.images || [])
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
  }, [artifact?.id])

  // Sync audio config & start/stop audio engine with playback
  React.useEffect(() => {
    const engine = audioRef.current
    if (!engine) return
    engine.setConfig({
      musicPreset,
      musicVolume,
      sfxEnabled,
      sfxVolume,
      muted: !soundEnabled,
    })
    if (soundEnabled && playing && !exportState.active) {
      engine.start()
    } else if (!exportState.active) {
      engine.stop()
    }
  }, [soundEnabled, playing, musicPreset, musicVolume, sfxEnabled, sfxVolume, exportState.active])

  // Draw current frame
  const paintAt = React.useCallback(
    (tVal, { triggerAudio = false } = {}) => {
      const canvas = canvasRef.current
      if (!canvas || !activeCompiled.fn) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const timing = resolveSceneAtTime(timeline, tVal)
      if (triggerAudio && soundEnabledRef.current) {
        audioRef.current?.onSceneChange(timing.sceneIndex, timeline.scenes.length)
      }
      const err = renderVideoFrame({
        ctx,
        compiledFn: activeCompiled.fn,
        timing,
        themeKey,
        subject: artifact?.subject || artifact?.title || '',
        images: artifact?.images || [],
        fps,
        onSfx: triggerAudio && soundEnabledRef.current
          ? (type, key) => audioRef.current?.playSfx(type, key)
          : undefined,
      })
      setRuntimeError((prev) => (prev === err ? prev : err))
    },
    [activeCompiled.fn, timeline, themeKey, artifact?.subject, artifact?.title, artifact?.images, fps]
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

      if (!exportingRef.current) {
        paintAt(timeRef.current, { triggerAudio: playingRef.current })
      }

      if (now - lastUiSync >= 50 || !playingRef.current) {
        lastUiSync = now
        setCurrentTime(timeRef.current)
      }

      rafId = requestAnimationFrame(tick)
    }

    paintAt(timeRef.current, { triggerAudio: false })
    rafId = requestAnimationFrame(tick)
    const unsubImages = onVideoImageLoaded(() => {
      if (!playingRef.current && !exportingRef.current) {
        paintAt(timeRef.current, { triggerAudio: false })
      }
    })
    return () => {
      cancelAnimationFrame(rafId)
      unsubImages()
    }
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
      audioRef.current?.dispose()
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
      audioRef.current?.resetCues()
      paintAt(clamped, { triggerAudio: false })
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
        audioRef.current?.resetCues()
      }
      setPlaying(true)
    }
  }, [timeline.totalDuration])

  const toggleSound = () => {
    const next = !soundEnabled
    setSoundEnabled(next)
    if (next) {
      audioRef.current?.ensureContext()
      audioRef.current?.playSfx('tick', '')
    }
  }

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

  const persistVideoPatch = (patch) => {
    if (!activeSessionId || !artifact?.id) return
    updateArtifact(activeSessionId, artifact.id, {
      ...artifact,
      theme: themeKey,
      scenes: scenesState,
      code: activeCode,
      audio: { music: musicPreset, sfx: sfxEnabled },
      ...patch,
    })
  }

  const applyEditedCode = () => {
    setActiveCode(draftCode)
    persistVideoPatch({ code: draftCode })
    if (timeRef.current >= timeline.totalDuration) seekTo(0)
    setPlaying(true)
  }

  const updateSceneProp = (idx, field, value) => {
    const next = scenesState.map((sc, i) => (i === idx ? { ...sc, [field]: value } : sc))
    setScenesState(next)
    persistVideoPatch({ scenes: next })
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

  const scrubFromPointer = (clientX) => {
    const el = trackLaneRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const frac = Math.max(0, Math.min(1, (clientX - rect.left) / (rect.width || 1)))
    seekTo(frac * timeline.totalDuration)
  }

  const exportWebmVideo = async () => {
    const canvas = canvasRef.current
    if (!canvas || !activeCompiled.fn) return
    if (typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      setExportState({
        active: false,
        pct: 0,
        remainingSec: 0,
        error: 'WebM recording is not supported in this browser. Use Download .html instead.',
      })
      return
    }

    exportAbortRef.current = false
    playingRef.current = false
    setPlaying(false)
    exportingRef.current = true

    const stream = canvas.captureStream(fps)
    let exportAudioStream = null
    if (soundEnabled && (musicPreset !== 'off' || sfxEnabled) && audioRef.current) {
      audioRef.current.resetCues()
      audioRef.current.setConfig({
        musicPreset,
        musicVolume,
        sfxEnabled,
        sfxVolume,
        muted: false,
      })
      exportAudioStream = audioRef.current.start({ forExport: true })
      if (exportAudioStream) {
        exportAudioStream.getAudioTracks().forEach((tr) => stream.addTrack(tr))
      }
    }

    const mimeCandidates = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp9',
      'video/webm',
    ]
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm'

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
      paintAt(t, { triggerAudio: Boolean(exportAudioStream) })
      setExportState({
        active: true,
        pct: Math.min(99, Math.round((t / (total || 1)) * 100)),
        remainingSec: Math.max(0, Math.ceil(total - t)),
        error: '',
      })
      await new Promise((r) => setTimeout(r, stepMs))
      t += 1 / fps
    }

    audioRef.current?.stop()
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
  const currentFrame = Math.round(currentTime * fps)
  const totalFrames = Math.max(1, Math.round(timeline.totalDuration * fps))
  const playheadPct = timeline.totalDuration > 0 ? (currentTime / timeline.totalDuration) * 100 : 0
  const activePresetLabel = AUDIO_PRESETS.find((p) => p.id === musicPreset)?.label || 'Warm Rhodes'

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
        } else if (e.key.toLowerCase() === 'm') {
          toggleSound()
        }
      }}
    >
      {/* Remotion / Hyperframe Studio Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))]/50 px-3.5 py-2">
        <div className="flex items-center gap-2">
          <span className="hidden rounded border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] px-2 py-0.5 font-mono text-[0.6875rem] tabular-nums text-soft sm:inline-flex">
            {VIDEO_WIDTH}×{VIDEO_HEIGHT} · {fps}fps
          </span>
          <div
            className="inline-flex items-center gap-1.5 rounded-md border border-[hsl(var(--ink))]/[0.09] bg-[hsl(var(--card))] px-2 py-1"
            aria-label="Video palette"
          >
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
                    : 'border-transparent opacity-75 hover:opacity-100'
                )}
                style={{ backgroundColor: t.dot }}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Mode Switcher: Studio / Split / Code */}
          <div className="inline-flex rounded-md border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--surface-2))] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('studio')}
              className={cn(
                'inline-flex h-6 items-center gap-1 rounded px-2 text-[0.75rem] transition-colors',
                viewMode === 'studio'
                  ? 'bg-[hsl(var(--card))] font-medium text-ink shadow-sm'
                  : 'text-soft hover:text-ink'
              )}
            >
              <Play className="h-3 w-3" />
              <span>Studio</span>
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

          {/* Props Inspector Toggle */}
          {viewMode !== 'code' && (
            <button
              type="button"
              onClick={() => setInspectorOpen((v) => !v)}
              data-active={inspectorOpen}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] px-2 text-[0.75rem] font-medium text-soft transition-colors hover:text-ink data-[active=true]:border-[hsl(var(--accent))]/45 data-[active=true]:bg-[hsl(var(--accent))]/10 data-[active=true]:text-ink"
              title="Edit scene props and captions"
            >
              <SlidersHorizontal className="h-3 w-3" />
              <span className="hidden sm:inline">Props</span>
            </button>
          )}

          {/* Audio Mixer Button + Popover */}
          <div className="relative">
            <div className="inline-flex items-center overflow-hidden rounded-md border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))]">
              <button
                type="button"
                onClick={toggleSound}
                aria-label={soundEnabled ? 'Mute video audio' : 'Enable video music and sound effects'}
                title={soundEnabled ? 'Mute music & SFX (M)' : 'Enable music & SFX (M)'}
                className={cn(
                  'inline-flex h-7 items-center gap-1.5 px-2 text-[0.75rem] font-medium transition-colors',
                  soundEnabled
                    ? 'bg-[hsl(var(--accent))]/15 text-[hsl(var(--accent))]'
                    : 'text-soft hover:text-ink'
                )}
              >
                {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{soundEnabled ? 'Sound on' : 'Audio'}</span>
              </button>
              <button
                type="button"
                onClick={() => setAudioMenuOpen((v) => !v)}
                aria-label="Open music and SFX mixer"
                title="Choose music track and SFX"
                data-active={audioMenuOpen}
                className="flex h-7 items-center gap-1 border-l border-[hsl(var(--ink))]/[0.08] px-2 text-[0.72rem] font-medium text-soft transition-colors hover:bg-[hsl(var(--surface-2))] hover:text-ink data-[active=true]:bg-[hsl(var(--ink))]/[0.08] data-[active=true]:text-ink"
              >
                <Music2 className="h-3 w-3" />
                <span className="hidden sm:inline">Mixer</span>
              </button>
            </div>

            {audioMenuOpen && (
              <>
                <button
                  type="button"
                  className="fixed inset-0 z-30 cursor-default"
                  aria-label="Close audio mixer"
                  onClick={() => setAudioMenuOpen(false)}
                />
                <div className="absolute right-0 top-9 z-40 w-64 rounded-xl border border-[hsl(var(--ink))]/[0.12] bg-[hsl(var(--popover))] p-3 shadow-lift">
                  <div className="flex items-center justify-between">
                    <span className="text-[0.78rem] font-semibold text-ink">Studio Audio Mixer</span>
                    <button
                      type="button"
                      onClick={toggleSound}
                      className={cn(
                        'rounded px-2 py-0.5 text-[0.72rem] font-medium',
                        soundEnabled
                          ? 'bg-[hsl(var(--accent))]/15 text-[hsl(var(--accent))]'
                          : 'bg-[hsl(var(--surface-2))] text-soft'
                      )}
                    >
                      {soundEnabled ? 'Active' : 'Muted'}
                    </button>
                  </div>

                  <div className="mt-2.5 space-y-2">
                    <p className="text-[0.72rem] font-medium text-muted-ink">Background score</p>
                    <div className="grid grid-cols-2 gap-1">
                      {AUDIO_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setMusicPreset(preset.id)
                            if (preset.id !== 'off' && !soundEnabled) setSoundEnabled(true)
                            persistVideoPatch({ audio: { music: preset.id, sfx: sfxEnabled } })
                          }}
                          className={cn(
                            'rounded-md border px-2 py-1.5 text-left text-[0.72rem] transition-colors',
                            musicPreset === preset.id
                              ? 'border-[hsl(var(--accent))]/50 bg-[hsl(var(--accent))]/12 font-medium text-ink'
                              : 'border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--surface-2))] text-soft hover:text-ink'
                          )}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    <div className="pt-1">
                      <div className="flex items-center justify-between text-[0.72rem] text-soft">
                        <span>Music level</span>
                        <span className="font-mono tabular-nums">{Math.round(musicVolume * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={musicVolume}
                        onChange={(e) => setMusicVolume(Number(e.target.value))}
                        className="mt-1 h-1 w-full accent-[hsl(var(--accent))]"
                      />
                    </div>

                    <div className="flex items-center justify-between border-t border-[hsl(var(--ink))]/[0.08] pt-2">
                      <span className="text-[0.75rem] text-ink">Scene & motion SFX</span>
                      <button
                        type="button"
                        onClick={() => {
                          const next = !sfxEnabled
                          setSfxEnabled(next)
                          if (next && !soundEnabled) setSoundEnabled(true)
                          persistVideoPatch({ audio: { music: musicPreset, sfx: next } })
                        }}
                        className={cn(
                          'rounded border px-2 py-0.5 text-[0.72rem] font-medium',
                          sfxEnabled
                            ? 'border-[hsl(var(--accent))]/45 bg-[hsl(var(--accent))]/12 text-[hsl(var(--accent))]'
                            : 'border-[hsl(var(--ink))]/[0.1] text-soft'
                        )}
                      >
                        {sfxEnabled ? 'On' : 'Off'}
                      </button>
                    </div>

                    {speechSupported && (
                      <div className="flex items-center justify-between border-t border-[hsl(var(--ink))]/[0.08] pt-2">
                        <span className="text-[0.75rem] text-ink">Spoken captions</span>
                        <button
                          type="button"
                          onClick={() => setVoiceOn((v) => !v)}
                          className={cn(
                            'rounded border px-2 py-0.5 text-[0.72rem] font-medium',
                            voiceOn
                              ? 'border-[hsl(var(--accent))]/45 bg-[hsl(var(--accent))]/12 text-[hsl(var(--accent))]'
                              : 'border-[hsl(var(--ink))]/[0.1] text-soft'
                          )}
                        >
                          {voiceOn ? 'On' : 'Off'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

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
                : 'Render and download WebM video (includes audio when enabled)'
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

      {/* Main Studio Area */}
      <div className="overlay-scroll flex-1 overflow-y-auto p-3.5 md:p-4">
        <div className={cn('flex flex-col gap-3.5', viewMode === 'split' && 'h-full')}>
          {viewMode !== 'code' && (
            <div className="space-y-3">
              {/* Viewport Stage */}
              <div
                ref={stageRef}
                className="studio-checker relative overflow-hidden rounded-xl border border-[hsl(var(--ink))]/[0.12] p-2 shadow-lift sm:p-3"
              >
                <div className="relative overflow-hidden rounded-lg border border-white/10 bg-[#090d16]">
                  <canvas
                    ref={canvasRef}
                    width={VIDEO_WIDTH}
                    height={VIDEO_HEIGHT}
                    onClick={togglePlay}
                    className="block aspect-video w-full cursor-pointer"
                  />

                  {/* Subtle Studio Frame HUD */}
                  <div className="pointer-events-none absolute left-2.5 top-2.5 flex items-center gap-1.5 rounded-md border border-white/10 bg-black/55 px-2 py-0.5 font-mono text-[0.6875rem] tabular-nums text-slate-200 backdrop-blur-sm">
                    <span>
                      f {String(currentFrame).padStart(4, '0')} / {String(totalFrames).padStart(4, '0')}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    aria-label="Fullscreen stage"
                    title="Fullscreen stage"
                    className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-md border border-white/12 bg-black/55 text-slate-200 backdrop-blur-sm transition-colors hover:bg-black/80"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </button>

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
                    <div className="pointer-events-none absolute inset-x-3 top-11 z-10 flex items-center justify-between gap-2 rounded-lg border border-amber-300/30 bg-black/75 px-3 py-2 text-[0.72rem] text-amber-100 backdrop-blur-sm">
                      <span className="truncate">
                        Render code fell back to safe scene sequencer.
                      </span>
                      <button
                        type="button"
                        onClick={() => setViewMode('code')}
                        className="pointer-events-auto shrink-0 rounded bg-white/15 px-2 py-1 font-medium hover:bg-white/25"
                      >
                        Fix Code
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
              </div>

              {exportState.error && (
                <p className="rounded-lg border border-[hsl(var(--danger))]/30 bg-[hsl(var(--danger))]/10 px-3 py-2 text-[0.75rem] text-ink">
                  {exportState.error}
                </p>
              )}

              {/* Remotion / Hyperframe Multi-Track NLE Timeline */}
              <div className="overflow-hidden rounded-xl border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--surface-2))]">
                {/* Transport Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[hsl(var(--ink))]/[0.08] px-3 py-2">
                  <div className="flex items-center gap-1.5">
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
                      title="Restart composition"
                      aria-label="Restart"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-soft transition-colors hover:bg-[hsl(var(--ink))]/[0.06] hover:text-ink"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                    <span className="ml-1 font-mono text-[0.75rem] tabular-nums text-ink">
                      {formatClock(currentTime, true)}{' '}
                      <span className="text-muted-ink">/ {formatClock(timeline.totalDuration)}</span>
                    </span>
                  </div>

                  {/* Accessible range scrub input + speed */}
                  <div className="flex flex-1 items-center gap-2 px-2">
                    <input
                      type="range"
                      min={0}
                      max={timeline.totalDuration}
                      step={0.05}
                      value={currentTime}
                      onChange={(e) => seekTo(Number(e.target.value))}
                      aria-label="Video timeline"
                      className="h-1 w-full cursor-pointer accent-[hsl(var(--accent))]"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="hidden font-mono text-[0.6875rem] text-muted-ink sm:inline">
                      Scene {timing.sceneIndex + 1}/{timeline.scenes.length}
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
                </div>

                {/* Multi-Track Sequencer Grid */}
                <div className="grid grid-cols-[84px_1fr] text-[0.7rem]">
                  {/* Track Labels Column */}
                  <div className="flex flex-col divide-y divide-[hsl(var(--ink))]/[0.07] border-r border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--card))]/55 font-mono text-muted-ink">
                    <div className="flex h-6 items-center whitespace-nowrap px-2.5 text-[0.65rem]">Time</div>
                    <div className="flex h-9 items-center whitespace-nowrap px-2.5 font-medium text-ink">V1 · Seq</div>
                    <div className="flex h-7 items-center whitespace-nowrap px-2.5">T1 · Cap</div>
                    <div className="flex h-8 items-center whitespace-nowrap px-2.5">A1 · Audio</div>
                  </div>

                  {/* Tracks Interactive Area */}
                  <div
                    ref={trackLaneRef}
                    onPointerDown={(e) => {
                      scrubbingRef.current = true
                      e.currentTarget.setPointerCapture?.(e.pointerId)
                      scrubFromPointer(e.clientX)
                    }}
                    onPointerMove={(e) => {
                      if (scrubbingRef.current) scrubFromPointer(e.clientX)
                    }}
                    onPointerUp={() => {
                      scrubbingRef.current = false
                    }}
                    className="relative cursor-ew-resize select-none divide-y divide-[hsl(var(--ink))]/[0.07] overflow-hidden"
                  >
                    {/* Time Ruler */}
                    <div className="relative flex h-6 items-center justify-between px-2 font-mono text-[0.65rem] tabular-nums text-muted-ink">
                      {[0, 0.25, 0.5, 0.75, 1].map((frac) => (
                        <span key={frac}>{formatClock(timeline.totalDuration * frac)}</span>
                      ))}
                    </div>

                    {/* Track V1: Scene Sequences */}
                    <div className="flex h-9 items-center gap-0.5 px-1 py-1">
                      {timeline.scenes.map((sc, idx) => {
                        const widthPct = (sc.duration / (timeline.totalDuration || 1)) * 100
                        const isActive = idx === timing.sceneIndex
                        return (
                          <button
                            key={sc.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              seekTo(sc.start)
                            }}
                            style={{ width: `${widthPct}%` }}
                            title={`${idx + 1}. ${sc.title} (${sc.duration}s)`}
                            className={cn(
                              'flex h-full min-w-[24px] items-center gap-1 overflow-hidden rounded border px-1.5 text-left transition-colors',
                              isActive
                                ? 'border-[hsl(var(--accent))] bg-[hsl(var(--accent))]/20 text-ink'
                                : 'border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] text-soft hover:border-[hsl(var(--ink))]/25 hover:text-ink'
                            )}
                          >
                            <span className="shrink-0 font-mono text-[0.65rem] text-[hsl(var(--accent))]">
                              {idx + 1}
                            </span>
                            <span className="truncate text-[0.6875rem] font-medium">{sc.title}</span>
                          </button>
                        )
                      })}
                    </div>

                    {/* Track T1: Caption Blocks */}
                    <div className="flex h-7 items-center gap-0.5 px-1 py-1">
                      {timeline.scenes.map((sc, idx) => {
                        const widthPct = (sc.duration / (timeline.totalDuration || 1)) * 100
                        const isActive = idx === timing.sceneIndex
                        return (
                          <div
                            key={sc.id}
                            style={{ width: `${widthPct}%` }}
                            className={cn(
                              'flex h-full min-w-[20px] items-center overflow-hidden rounded border px-1.5',
                              isActive
                                ? 'border-[hsl(var(--ink))]/20 bg-[hsl(var(--ink))]/[0.07] text-ink'
                                : 'border-[hsl(var(--ink))]/[0.06] bg-[hsl(var(--card))]/60 text-muted-ink'
                            )}
                          >
                            <span className="truncate text-[0.65rem]">
                              {sc.caption || sc.title}
                            </span>
                          </div>
                        )
                      })}
                    </div>

                    {/* Track A1: Background Music Bed + SFX Cue Markers */}
                    <div className="relative flex h-8 items-center justify-between gap-0.5 px-2 py-1">
                      <div className="flex h-full flex-1 items-center gap-[3px] overflow-hidden opacity-85">
                        {WAVEFORM_BARS.map((h, i) => (
                          <span
                            key={i}
                            className={cn(
                              'flex-1 rounded-full transition-colors',
                              soundEnabled && musicPreset !== 'off'
                                ? 'bg-[hsl(var(--accent))]/55'
                                : 'bg-[hsl(var(--ink))]/15'
                            )}
                            style={{ height: `${soundEnabled && musicPreset !== 'off' ? h : 24}%` }}
                          />
                        ))}
                      </div>
                      <span className="ml-2 shrink-0 rounded bg-[hsl(var(--card))] px-1.5 py-0.5 font-mono text-[0.625rem] text-soft">
                        {soundEnabled ? `${activePresetLabel}${sfxEnabled ? ' + SFX' : ''}` : 'Audio muted'}
                      </span>

                      {/* Scene Transition SFX Diamonds */}
                      {timeline.scenes.slice(1).map((sc) => (
                        <span
                          key={`sfx-${sc.id}`}
                          title={`Transition SFX at ${formatClock(sc.start)}`}
                          style={{ left: `${(sc.start / (timeline.totalDuration || 1)) * 100}%` }}
                          className={cn(
                            'pointer-events-none absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[1px]',
                            sfxEnabled && soundEnabled
                              ? 'bg-[hsl(var(--lamp))]'
                              : 'bg-[hsl(var(--ink))]/30'
                          )}
                        />
                      ))}
                    </div>

                    {/* Playhead Needle */}
                    <div
                      className="pointer-events-none absolute bottom-0 top-0 z-10 w-[1.5px] bg-[hsl(var(--accent))]"
                      style={{ left: `${playheadPct}%` }}
                    >
                      <span className="absolute -left-[4px] top-0 h-2.5 w-2.5 rounded-b-sm bg-[hsl(var(--accent))]" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Active Scene Caption Bar */}
              {(timing.scene?.caption || timing.scene?.title) && (
                <div className="flex items-start justify-between gap-3 rounded-xl border border-[hsl(var(--ink))]/[0.08] bg-[hsl(var(--card))] px-3.5 py-2.5">
                  <div className="min-w-0">
                    <p className="font-mono text-[0.72rem] text-[hsl(var(--accent))]">
                      Scene {timing.sceneIndex + 1} · {timing.scene.title}
                    </p>
                    {timing.scene.caption && (
                      <p className="mt-0.5 text-[0.84rem] leading-relaxed text-ink">
                        {timing.scene.caption}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 font-mono text-[0.72rem] tabular-nums text-muted-ink">
                    {timing.scene.duration}s
                  </span>
                </div>
              )}

              {/* Remotion-style Scene Props Inspector (Collapsible) */}
              {inspectorOpen && (
                <div className="rounded-xl border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] p-3.5">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[0.78rem] font-semibold text-ink">
                      <Sparkles className="h-3.5 w-3.5 text-[hsl(var(--accent))]" />
                      <span>Scene {timing.sceneIndex + 1} Props</span>
                    </span>
                    <span className="font-mono text-[0.7rem] text-muted-ink">
                      Live composition inputs
                    </span>
                  </div>
                  {scenesState[timing.sceneIndex] && (
                    <div className="grid gap-2.5 sm:grid-cols-[1fr_96px]">
                      <div>
                        <label className="block text-[0.7rem] font-medium text-soft">Title</label>
                        <input
                          type="text"
                          value={scenesState[timing.sceneIndex].title || ''}
                          onChange={(e) => updateSceneProp(timing.sceneIndex, 'title', e.target.value)}
                          className="mt-1 h-8 w-full rounded-md border border-[hsl(var(--ink))]/[0.12] bg-[hsl(var(--surface-2))] px-2.5 text-[0.8rem] text-ink outline-none focus:border-[hsl(var(--accent))]"
                        />
                      </div>
                      <div>
                        <label className="block text-[0.7rem] font-medium text-soft">Duration (s)</label>
                        <input
                          type="number"
                          min={2}
                          max={30}
                          value={scenesState[timing.sceneIndex].duration || 5}
                          onChange={(e) =>
                            updateSceneProp(
                              timing.sceneIndex,
                              'duration',
                              Math.max(2, Math.min(30, Number(e.target.value) || 5))
                            )
                          }
                          className="mt-1 h-8 w-full rounded-md border border-[hsl(var(--ink))]/[0.12] bg-[hsl(var(--surface-2))] px-2.5 font-mono text-[0.8rem] text-ink outline-none focus:border-[hsl(var(--accent))]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[0.7rem] font-medium text-soft">Caption / Voiceover</label>
                        <input
                          type="text"
                          value={scenesState[timing.sceneIndex].caption || ''}
                          onChange={(e) => updateSceneProp(timing.sceneIndex, 'caption', e.target.value)}
                          className="mt-1 h-8 w-full rounded-md border border-[hsl(var(--ink))]/[0.12] bg-[hsl(var(--surface-2))] px-2.5 text-[0.8rem] text-ink outline-none focus:border-[hsl(var(--accent))]"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Code Editor Section */}
          {viewMode !== 'studio' && (
            <div className="flex min-h-[260px] flex-1 flex-col overflow-hidden rounded-xl border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--surface-2))]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[hsl(var(--ink))]/[0.08] px-3 py-2">
                <div className="flex items-center gap-2">
                  <Code2 className="h-3.5 w-3.5 text-[hsl(var(--accent))]" />
                  <span className="font-mono text-[0.75rem] font-medium text-ink">
                    render(ctx, api)
                  </span>
                  <span className="text-[0.6875rem] text-muted-ink">1280×720 · Hyperframe/Remotion API</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={copyCode}
                    className="inline-flex h-7 items-center gap-1 rounded border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] px-2 text-[0.75rem] text-soft hover:text-ink"
                  >
                    {copiedCode ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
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
                className="overlay-scroll min-h-[240px] w-full flex-1 resize-y bg-[#0b101b] p-3.5 font-mono text-[0.78rem] leading-relaxed text-[#e2e8f0] outline-none"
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
          <span>Tweak scene</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => jumpScene(-1)}
            disabled={timing.sceneIndex === 0}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-[hsl(var(--ink))]/[0.1] bg-[hsl(var(--card))] px-2.5 text-[0.8125rem] font-medium text-ink transition-colors hover:bg-[hsl(var(--surface-2))] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.6} />
            <span>Prev</span>
          </button>
          <button
            type="button"
            onClick={() => jumpScene(1)}
            disabled={timing.sceneIndex >= timeline.scenes.length - 1}
            className="inline-flex h-8 items-center gap-1 rounded-md bg-[hsl(var(--accent))] px-3 text-[0.8125rem] font-medium text-[hsl(var(--accent-foreground))] transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>
      </div>
    </div>
  )
}

export default VideoCanvasView
