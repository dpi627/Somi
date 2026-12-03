import type {
  AudioBufferLike,
  AudioBufferSourceNodeLike,
  AudioContextLike,
  AudioNodeLike,
  OscillatorNodeLike,
} from '../audioContextFactory'
import { createPinkNoiseBuffer } from '../noiseGenerator'
import type { TrackSource } from '../trackSource'

interface HarmonicVoiceSpec {
  type: OscillatorType
  frequency: number
  detuneCents: number
  gain: number
}

const HARMONIC_VOICES: readonly HarmonicVoiceSpec[] = [
  { type: 'sine', frequency: 73.42, detuneCents: 0, gain: 0.14 },
  { type: 'triangle', frequency: 73.42, detuneCents: 4, gain: 0.05 },
  { type: 'sine', frequency: 110.0, detuneCents: -3, gain: 0.08 },
  { type: 'sine', frequency: 110.0, detuneCents: 3, gain: 0.07 },
  { type: 'sine', frequency: 164.81, detuneCents: 0, gain: 0.04 },
]

const TIDE_PULSE_HZ = 55 / 60
const TIDE_SWELL_HZ = 55 / 120

/**
 * Synthesizes the Slow Tide soundscape using warm harmonic drones and
 * ~55 BPM / half-time LFO-modulated ocean surf texture.
 */
export class SlowTideTrackSource implements TrackSource {
  readonly id = 'slow-tide' as const

  private ctx: AudioContextLike | null = null
  private surfBuffer: AudioBufferLike | null = null
  private oscillators: OscillatorNodeLike[] = []
  private bufferSource: AudioBufferSourceNodeLike | null = null
  private nodes: AudioNodeLike[] = []
  private stopped = false

  async prepare(
    ctx: AudioContextLike,
    onProgress?: (progress: number) => void,
  ): Promise<void> {
    if (!this.surfBuffer) {
      this.surfBuffer = createPinkNoiseBuffer(ctx, 5)
    }
    onProgress?.(1)
  }

  start(ctx: AudioContextLike, dest: AudioNodeLike): void {
    this.ctx = ctx
    this.stopped = false
    if (!this.surfBuffer) {
      this.surfBuffer = createPinkNoiseBuffer(ctx, 5)
    }

    const now = ctx.currentTime
    const output = ctx.createGain()
    // Ramp cleanly from 0 over 40ms to prevent any click or step transient
    output.gain.setValueAtTime(0, now)
    output.gain.linearRampToValueAtTime(0.85, now + 0.04)
    output.connect(dest)
    this.nodes.push(output)

    const chordFilter = ctx.createBiquadFilter()
    chordFilter.type = 'lowpass'
    chordFilter.frequency.setValueAtTime(360, now)
    chordFilter.Q.setValueAtTime(0.707, now)
    chordFilter.connect(output)
    this.nodes.push(chordFilter)

    for (const voice of HARMONIC_VOICES) {
      const osc = ctx.createOscillator()
      osc.type = voice.type
      osc.frequency.setValueAtTime(voice.frequency, now)
      osc.detune.setValueAtTime(voice.detuneCents, now)

      const voiceGain = ctx.createGain()
      voiceGain.gain.setValueAtTime(voice.gain, now)

      osc.connect(voiceGain)
      voiceGain.connect(chordFilter)
      osc.start(now)

      this.oscillators.push(osc)
      this.nodes.push(osc, voiceGain)
    }

    const surfSource = ctx.createBufferSource()
    surfSource.buffer = this.surfBuffer
    surfSource.loop = true

    const surfFilter = ctx.createBiquadFilter()
    surfFilter.type = 'lowpass'
    surfFilter.frequency.setValueAtTime(520, now)
    surfFilter.Q.setValueAtTime(0.65, now)

    const surfGain = ctx.createGain()
    surfGain.gain.setValueAtTime(0.21, now)

    const swellLfo = ctx.createOscillator()
    swellLfo.type = 'sine'
    swellLfo.frequency.setValueAtTime(TIDE_SWELL_HZ, now)

    const swellDepth = ctx.createGain()
    swellDepth.gain.setValueAtTime(0.08, now)

    swellLfo.connect(swellDepth)
    swellDepth.connect(surfGain.gain)
    swellLfo.start(now)

    const pulseLfo = ctx.createOscillator()
    pulseLfo.type = 'sine'
    pulseLfo.frequency.setValueAtTime(TIDE_PULSE_HZ, now)

    const pulseFilterDepth = ctx.createGain()
    pulseFilterDepth.gain.setValueAtTime(90, now)

    pulseLfo.connect(pulseFilterDepth)
    pulseFilterDepth.connect(surfFilter.frequency)
    pulseLfo.start(now)

    surfSource.connect(surfFilter)
    surfFilter.connect(surfGain)
    surfGain.connect(output)
    surfSource.start(now)

    this.bufferSource = surfSource
    this.oscillators.push(swellLfo, pulseLfo)
    this.nodes.push(
      surfSource,
      surfFilter,
      surfGain,
      swellLfo,
      swellDepth,
      pulseLfo,
      pulseFilterDepth,
    )
  }

  stop(atTime?: number): void {
    if (this.stopped) return
    this.stopped = true

    const stopAt = atTime ?? this.ctx?.currentTime ?? 0
    for (const osc of this.oscillators) {
      try {
        osc.stop(stopAt)
      } catch {
        // Ignore already-stopped oscillator
      }
    }
    if (this.bufferSource) {
      try {
        this.bufferSource.stop(stopAt)
      } catch {
        // Ignore already-stopped buffer source
      }
    }
  }

  dispose(): void {
    this.stop()
    for (const node of this.nodes) {
      try {
        node.disconnect()
      } catch {
        // Ignore already-disconnected node
      }
    }
    this.oscillators = []
    this.bufferSource = null
    this.ctx = null
    this.nodes = []
  }
}

/** Creates a Slow Tide synthesized soundscape source. */
export function createSlowTideTrack(): TrackSource {
  return new SlowTideTrackSource()
}
