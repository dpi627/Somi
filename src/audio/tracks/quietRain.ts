import type {
  AudioBufferLike,
  AudioBufferSourceNodeLike,
  AudioContextLike,
  AudioNodeLike,
  BiquadFilterNodeLike,
  GainNodeLike,
  OscillatorNodeLike,
} from '../audioContextFactory'
import { createPinkNoiseBuffer } from '../noiseGenerator'
import type { TrackSource } from '../trackSource'

interface ActivePadVoice {
  osc: OscillatorNodeLike
  gainNode: GainNodeLike
  cleanupTimer: ReturnType<typeof setTimeout> | null
  stopped: boolean
}

const PENTATONIC_CHORDS: readonly (readonly number[])[] = [
  [130.81, 196.0, 293.66],
  [146.83, 220.0, 329.63],
  [164.81, 261.63, 392.0],
  [196.0, 293.66, 440.0],
]

const CHORD_INTERVAL_MS = 5500
const VOICE_ATTACK_SEC = 2.0
const VOICE_HOLD_END_SEC = 3.2
const VOICE_RELEASE_END_SEC = 7.2

/**
 * Synthesizes the Quiet Rain soundscape with multi-layer filtered rain texture
 * and slow-attack pentatonic ambient chord voices.
 */
export class QuietRainTrackSource implements TrackSource {
  readonly id = 'quiet-rain' as const

  private ctx: AudioContextLike | null = null
  private rainBodyBuffer: AudioBufferLike | null = null
  private rainShimmerBuffer: AudioBufferLike | null = null
  private chordFilter: BiquadFilterNodeLike | null = null
  private bufferSources: AudioBufferSourceNodeLike[] = []
  private shimmerLfo: OscillatorNodeLike | null = null
  private activeVoices = new Set<ActivePadVoice>()
  private nodes: AudioNodeLike[] = []
  private chordTimer: ReturnType<typeof setInterval> | null = null
  private chordIndex = 0
  private stopped = false

  async prepare(
    ctx: AudioContextLike,
    onProgress?: (progress: number) => void,
  ): Promise<void> {
    if (!this.rainBodyBuffer) {
      this.rainBodyBuffer = createPinkNoiseBuffer(ctx, 5)
    }
    onProgress?.(0.5)
    if (!this.rainShimmerBuffer) {
      this.rainShimmerBuffer = createPinkNoiseBuffer(ctx, 4.3)
    }
    onProgress?.(1)
  }

  start(ctx: AudioContextLike, dest: AudioNodeLike): void {
    this.ctx = ctx
    this.stopped = false
    this.chordIndex = 0

    if (!this.rainBodyBuffer) {
      this.rainBodyBuffer = createPinkNoiseBuffer(ctx, 5)
    }
    if (!this.rainShimmerBuffer) {
      this.rainShimmerBuffer = createPinkNoiseBuffer(ctx, 4.3)
    }

    const now = ctx.currentTime
    const output = ctx.createGain()
    output.gain.setValueAtTime(0, now)
    output.gain.linearRampToValueAtTime(0.85, now + 0.04)
    output.connect(dest)
    this.nodes.push(output)

    // Layer 1: Warm lowpassed rain body
    const rainBodySource = ctx.createBufferSource()
    rainBodySource.buffer = this.rainBodyBuffer
    rainBodySource.loop = true

    const rainBodyFilter = ctx.createBiquadFilter()
    rainBodyFilter.type = 'lowpass'
    rainBodyFilter.frequency.setValueAtTime(950, now)
    rainBodyFilter.Q.setValueAtTime(0.6, now)

    const rainBodyGain = ctx.createGain()
    rainBodyGain.gain.setValueAtTime(0.22, now)

    rainBodySource.connect(rainBodyFilter)
    rainBodyFilter.connect(rainBodyGain)
    rainBodyGain.connect(output)
    rainBodySource.start(now)

    // Layer 2: Gentle bandpassed window rain shimmer with slow breeze LFO
    const rainShimmerSource = ctx.createBufferSource()
    rainShimmerSource.buffer = this.rainShimmerBuffer
    rainShimmerSource.loop = true

    const rainShimmerFilter = ctx.createBiquadFilter()
    rainShimmerFilter.type = 'bandpass'
    rainShimmerFilter.frequency.setValueAtTime(1850, now)
    rainShimmerFilter.Q.setValueAtTime(0.85, now)

    const rainShimmerGain = ctx.createGain()
    rainShimmerGain.gain.setValueAtTime(0.08, now)

    const shimmerLfo = ctx.createOscillator()
    shimmerLfo.type = 'sine'
    shimmerLfo.frequency.setValueAtTime(0.08, now)

    const shimmerDepth = ctx.createGain()
    shimmerDepth.gain.setValueAtTime(0.025, now)

    shimmerLfo.connect(shimmerDepth)
    shimmerDepth.connect(rainShimmerGain.gain)
    shimmerLfo.start(now)

    rainShimmerSource.connect(rainShimmerFilter)
    rainShimmerFilter.connect(rainShimmerGain)
    rainShimmerGain.connect(output)
    rainShimmerSource.start(now)

    // Layer 3: Slow-attack pentatonic ambient chord voices
    const chordFilter = ctx.createBiquadFilter()
    chordFilter.type = 'lowpass'
    chordFilter.frequency.setValueAtTime(880, now)
    chordFilter.Q.setValueAtTime(0.707, now)
    chordFilter.connect(output)

    this.chordFilter = chordFilter
    this.shimmerLfo = shimmerLfo
    this.bufferSources.push(rainBodySource, rainShimmerSource)
    this.nodes.push(
      rainBodySource,
      rainBodyFilter,
      rainBodyGain,
      rainShimmerSource,
      rainShimmerFilter,
      rainShimmerGain,
      shimmerLfo,
      shimmerDepth,
      chordFilter,
    )

    this.triggerNextChord(ctx)
    this.chordTimer = setInterval(() => {
      if (this.stopped || !this.ctx) return
      this.triggerNextChord(this.ctx)
    }, CHORD_INTERVAL_MS)
  }

  stop(atTime?: number): void {
    if (this.stopped) return
    this.stopped = true

    if (this.chordTimer !== null) {
      clearInterval(this.chordTimer)
      this.chordTimer = null
    }

    const stopAt = atTime ?? this.ctx?.currentTime ?? 0

    for (const src of this.bufferSources) {
      try {
        src.stop(stopAt)
      } catch {
        // Ignore already-stopped buffer source
      }
    }

    if (this.shimmerLfo) {
      try {
        this.shimmerLfo.stop(stopAt)
      } catch {
        // Ignore already-stopped oscillator
      }
    }

    for (const voice of this.activeVoices) {
      if (voice.cleanupTimer !== null) {
        clearTimeout(voice.cleanupTimer)
        voice.cleanupTimer = null
      }
      if (!voice.stopped) {
        voice.stopped = true
        try {
          voice.osc.stop(stopAt)
        } catch {
          // Ignore already-stopped oscillator
        }
      }
    }
  }

  dispose(): void {
    this.stop()
    for (const voice of this.activeVoices) {
      if (voice.cleanupTimer !== null) {
        clearTimeout(voice.cleanupTimer)
        voice.cleanupTimer = null
      }
      try {
        voice.osc.disconnect()
      } catch {
        // Ignore already-disconnected oscillator
      }
      try {
        voice.gainNode.disconnect()
      } catch {
        // Ignore already-disconnected gain
      }
    }
    this.activeVoices.clear()

    for (const node of this.nodes) {
      try {
        node.disconnect()
      } catch {
        // Ignore already-disconnected node
      }
    }

    this.bufferSources = []
    this.shimmerLfo = null
    this.chordFilter = null
    this.ctx = null
    this.nodes = []
  }

  private triggerNextChord(ctx: AudioContextLike): void {
    if (!this.chordFilter || this.stopped) return

    const chord = PENTATONIC_CHORDS[this.chordIndex % PENTATONIC_CHORDS.length]
    this.chordIndex += 1

    const now = ctx.currentTime
    const voiceGains = [0.055, 0.045, 0.035]

    chord.forEach((frequency, idx) => {
      const osc = ctx.createOscillator()
      osc.type = idx === 0 ? 'triangle' : 'sine'
      osc.frequency.setValueAtTime(frequency, now)

      const voiceGain = ctx.createGain()
      const peakGain = voiceGains[idx] ?? 0.035
      voiceGain.gain.setValueAtTime(0, now)
      voiceGain.gain.linearRampToValueAtTime(peakGain, now + VOICE_ATTACK_SEC)
      voiceGain.gain.setValueAtTime(peakGain, now + VOICE_HOLD_END_SEC)
      voiceGain.gain.linearRampToValueAtTime(0, now + VOICE_RELEASE_END_SEC)

      osc.connect(voiceGain)
      voiceGain.connect(this.chordFilter!)
      osc.start(now)

      const voice: ActivePadVoice = {
        osc,
        gainNode: voiceGain,
        cleanupTimer: null,
        stopped: false,
      }

      voice.cleanupTimer = setTimeout(() => {
        if (!voice.stopped) {
          voice.stopped = true
          try {
            voice.osc.stop(this.ctx?.currentTime ?? now + VOICE_RELEASE_END_SEC)
          } catch {
            // Ignore already-stopped oscillator
          }
        }
        try {
          voice.osc.disconnect()
        } catch {
          // Ignore already-disconnected oscillator
        }
        try {
          voice.gainNode.disconnect()
        } catch {
          // Ignore already-disconnected gain
        }
        this.activeVoices.delete(voice)
      }, Math.ceil((VOICE_RELEASE_END_SEC + 0.1) * 1000))

      this.activeVoices.add(voice)
    })
  }
}

/** Creates a Quiet Rain synthesized soundscape source. */
export function createQuietRainTrack(): TrackSource {
  return new QuietRainTrackSource()
}
