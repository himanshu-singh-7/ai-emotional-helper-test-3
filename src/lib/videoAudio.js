export const AUDIO_PRESETS = [
  { id: 'warm-pad', label: 'Warm Rhodes', hint: 'Soft ambient chords' },
  { id: 'study-pulse', label: 'Study Pulse', hint: 'Gentle minimal pluck' },
  { id: 'ambient-drone', label: 'Quiet Drift', hint: 'Low-pass harmonic bed' },
  { id: 'off', label: 'Silent', hint: 'No background music' },
]

export const SFX_CUE_TYPES = ['whoosh', 'pop', 'chime', 'tick', 'resolve']

// Warm major-9th / add9 progression in Hz (C4=261.63, A3=220, F3=174.61, G3=196)
const CHORD_PROGRESSION = [
  [130.81, 196.0, 246.94, 293.66, 329.63], // Cmaj9
  [110.0, 164.81, 220.0, 261.63, 329.63], // Am9
  [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9
  [196.0, 246.94, 293.66, 329.63, 440.0], // G6/9
]

function createNoiseBuffer(ctx, seconds = 0.6) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds))
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1
    // Pink-ish smoothing for soft breathy whoosh
    last = (last + 0.06 * white) / 1.06
    data[i] = last * 2.6
  }
  return buffer
}

export class VideoAudioEngine {
  constructor() {
    this.ctx = null
    this.masterGain = null
    this.musicGain = null
    this.sfxGain = null
    this.noiseBuffer = null
    this.exportDest = null

    this.musicPreset = 'warm-pad'
    this.musicVolume = 0.42
    this.sfxEnabled = true
    this.sfxVolume = 0.55
    this.muted = false

    this.playing = false
    this.timerId = null
    this.stepIndex = 0
    this.nextBeatAt = 0
    this.firedCues = new Set()
    this.lastSceneIndex = -1
  }

  ensureContext({ forExport = false } = {}) {
    if (typeof window === 'undefined') return null
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return null

    if (!this.ctx) {
      this.ctx = new AudioCtx()
      const compressor = this.ctx.createDynamicsCompressor()
      compressor.threshold.value = -16
      compressor.knee.value = 18
      compressor.ratio.value = 4
      compressor.attack.value = 0.005
      compressor.release.value = 0.18

      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = this.muted ? 0 : 0.85

      this.musicGain = this.ctx.createGain()
      this.musicGain.gain.value = this.musicVolume

      this.sfxGain = this.ctx.createGain()
      this.sfxGain.gain.value = this.sfxEnabled ? this.sfxVolume : 0

      this.musicGain.connect(this.masterGain)
      this.sfxGain.connect(this.masterGain)
      this.masterGain.connect(compressor)
      compressor.connect(this.ctx.destination)

      this.noiseBuffer = createNoiseBuffer(this.ctx, 0.7)
    }

    if (forExport && !this.exportDest && this.ctx.createMediaStreamDestination) {
      this.exportDest = this.ctx.createMediaStreamDestination()
      this.masterGain.connect(this.exportDest)
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  setConfig(next = {}) {
    if (typeof next.musicPreset === 'string') this.musicPreset = next.musicPreset
    if (typeof next.musicVolume === 'number') this.musicVolume = Math.max(0, Math.min(1, next.musicVolume))
    if (typeof next.sfxEnabled === 'boolean') this.sfxEnabled = next.sfxEnabled
    if (typeof next.sfxVolume === 'number') this.sfxVolume = Math.max(0, Math.min(1, next.sfxVolume))
    if (typeof next.muted === 'boolean') this.muted = next.muted

    if (this.ctx) {
      const now = this.ctx.currentTime
      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.85, now, 0.03)
      }
      if (this.musicGain) {
        this.musicGain.gain.setTargetAtTime(
          this.musicPreset === 'off' ? 0 : this.musicVolume,
          now,
          0.06
        )
      }
      if (this.sfxGain) {
        this.sfxGain.gain.setTargetAtTime(this.sfxEnabled ? this.sfxVolume : 0, now, 0.03)
      }
    }
  }

  resetCues() {
    this.firedCues.clear()
    this.lastSceneIndex = -1
  }

  start({ forExport = false } = {}) {
    const ctx = this.ensureContext({ forExport })
    if (!ctx) return null
    if (this.playing) return this.exportDest?.stream || null

    this.playing = true
    this.nextBeatAt = ctx.currentTime + 0.04
    this._scheduleLoop()
    this.timerId = setInterval(() => this._scheduleLoop(), 160)
    return this.exportDest?.stream || null
  }

  stop() {
    this.playing = false
    if (this.timerId) {
      clearInterval(this.timerId)
      this.timerId = null
    }
  }

  _scheduleLoop() {
    if (!this.playing || !this.ctx || this.musicPreset === 'off' || this.muted) return
    const lookahead = 0.45
    while (this.nextBeatAt < this.ctx.currentTime + lookahead) {
      this._scheduleBeat(this.nextBeatAt, this.stepIndex)
      const stepDur = this.musicPreset === 'study-pulse' ? 0.62 : 2.6
      this.nextBeatAt += stepDur
      this.stepIndex += 1
    }
  }

  _scheduleBeat(when, step) {
    if (!this.ctx || !this.musicGain) return
    const chord = CHORD_PROGRESSION[Math.floor(step / (this.musicPreset === 'study-pulse' ? 4 : 1)) % CHORD_PROGRESSION.length]

    if (this.musicPreset === 'warm-pad') {
      const filter = this.ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(720, when)
      filter.frequency.exponentialRampToValueAtTime(1150, when + 1.2)
      filter.frequency.exponentialRampToValueAtTime(640, when + 2.8)
      filter.connect(this.musicGain)

      chord.slice(0, 4).forEach((freq, idx) => {
        const osc = this.ctx.createOscillator()
        const gain = this.ctx.createGain()
        osc.type = idx === 0 ? 'sine' : 'triangle'
        osc.frequency.setValueAtTime(freq, when)
        osc.detune.setValueAtTime((idx - 1.5) * 4, when)

        const peak = idx === 0 ? 0.11 : 0.055
        gain.gain.setValueAtTime(0.0001, when)
        gain.gain.linearRampToValueAtTime(peak, when + 0.38)
        gain.gain.exponentialRampToValueAtTime(0.0001, when + 2.85)

        osc.connect(gain)
        gain.connect(filter)
        osc.start(when)
        osc.stop(when + 2.95)
      })
      return
    }

    if (this.musicPreset === 'study-pulse') {
      const note = chord[(step % 4) + 1] || chord[1]
      const osc = this.ctx.createOscillator()
      const gain = this.ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(note * 1.5, when)

      gain.gain.setValueAtTime(0.0001, when)
      gain.gain.linearRampToValueAtTime(0.07, when + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.52)

      osc.connect(gain)
      gain.connect(this.musicGain)
      osc.start(when)
      osc.stop(when + 0.56)

      if (step % 4 === 0) {
        const subOsc = this.ctx.createOscillator()
        const subGain = this.ctx.createGain()
        subOsc.type = 'sine'
        subOsc.frequency.setValueAtTime(chord[0], when)
        subGain.gain.setValueAtTime(0.0001, when)
        subGain.gain.linearRampToValueAtTime(0.11, when + 0.06)
        subGain.gain.exponentialRampToValueAtTime(0.0001, when + 2.3)
        subOsc.connect(subGain)
        subGain.connect(this.musicGain)
        subOsc.start(when)
        subOsc.stop(when + 2.4)
      }
      return
    }

    if (this.musicPreset === 'ambient-drone') {
      ;[chord[0], chord[1], chord[4]].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator()
        const gain = this.ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, when)
        gain.gain.setValueAtTime(0.0001, when)
        gain.gain.linearRampToValueAtTime(idx === 0 ? 0.1 : 0.045, when + 0.7)
        gain.gain.exponentialRampToValueAtTime(0.0001, when + 2.95)
        osc.connect(gain)
        gain.connect(this.musicGain)
        osc.start(when)
        osc.stop(when + 3.0)
      })
    }
  }

  onSceneChange(sceneIndex, totalScenes) {
    if (sceneIndex === this.lastSceneIndex) return
    const prev = this.lastSceneIndex
    this.lastSceneIndex = sceneIndex
    if (prev === -1) return
    if (sceneIndex === totalScenes - 1 && totalScenes > 1) {
      this.playSfx('resolve', `scene-resolve-${sceneIndex}`)
    } else {
      this.playSfx('whoosh', `scene-whoosh-${sceneIndex}`)
    }
  }

  playSfx(type = 'pop', cueKey = '') {
    if (!this.sfxEnabled || this.muted) return
    if (cueKey) {
      if (this.firedCues.has(cueKey)) return
      this.firedCues.add(cueKey)
    }

    const ctx = this.ensureContext()
    if (!ctx || !this.sfxGain) return
    const now = ctx.currentTime

    if (type === 'whoosh' && this.noiseBuffer) {
      const src = ctx.createBufferSource()
      src.buffer = this.noiseBuffer
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = 1.6
      filter.frequency.setValueAtTime(320, now)
      filter.frequency.exponentialRampToValueAtTime(1400, now + 0.11)
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.26)

      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.linearRampToValueAtTime(0.22, now + 0.08)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28)

      src.connect(filter)
      filter.connect(gain)
      gain.connect(this.sfxGain)
      src.start(now)
      src.stop(now + 0.3)
      return
    }

    if (type === 'chime') {
      ;[880, 1318.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, now)
        gain.gain.setValueAtTime(0.0001, now)
        gain.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.07, now + 0.01)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42)
        osc.connect(gain)
        gain.connect(this.sfxGain)
        osc.start(now)
        osc.stop(now + 0.45)
      })
      return
    }

    if (type === 'tick') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(1350, now)
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.03)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.linearRampToValueAtTime(0.11, now + 0.004)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04)
      osc.connect(gain)
      gain.connect(this.sfxGain)
      osc.start(now)
      osc.stop(now + 0.045)
      return
    }

    if (type === 'resolve') {
      ;[523.25, 659.25, 783.99].forEach((freq, idx) => {
        const t = now + idx * 0.065
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, t)
        gain.gain.setValueAtTime(0.0001, t)
        gain.gain.linearRampToValueAtTime(0.11, t + 0.015)
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55)
        osc.connect(gain)
        gain.connect(this.sfxGain)
        osc.start(t)
        osc.stop(t + 0.58)
      })
      return
    }

    // Default: soft 'pop'
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(480, now)
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.065)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.14, now + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075)
    osc.connect(gain)
    gain.connect(this.sfxGain)
    osc.start(now)
    osc.stop(now + 0.085)
  }

  dispose() {
    this.stop()
    if (this.ctx) {
      this.ctx.close().catch(() => {})
      this.ctx = null
      this.exportDest = null
    }
  }
}
