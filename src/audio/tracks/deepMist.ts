import type {
  AudioBufferLike,
  AudioBufferSourceNodeLike,
  AudioContextLike,
  AudioNodeLike,
  OscillatorNodeLike,
} from '../audioContextFactory'
import { createPinkNoiseBuffer } from '../noiseGenerator'
import type { TrackSource } from '../trackSource'

interface DroneVoiceSpec {
  type: OscillatorType
  frequency: number
  detuneCents: number
  gain: number
}

const DRONE_VOICES: readonly DroneVoiceSpec[] = [
  { type: 'sine', frequency: 65.41, detuneCents: 0, gain: 0.16 },
  { type: 'triangle', frequency: 65.41, detuneCents: 5, gain: 0.07 },
  { type: 'sine', frequency: 98.0, detuneCents: -4, gain: 0.08 },
  { type: 'sine', frequency: 98.0, detuneCents: 4, gain: 0.07 },
  { type: 'sine', frequency: 130.81, detuneCents: -2, gain: 0.035 },
]

export class DeepMistTrackSource implements TrackSource {
  readonly id = 'deep-mist' as const

  private ctx: AudioContextLike | null = null
  private mistBuffer: AudioBufferLike | null = null
  private oscillators: OscillatorNodeLike[] = []
  private bufferSource: AudioBufferSourceNodeLike | null = null
  private nodes: AudioNodeLike[] = []

  async prepare(
    ctx: AudioContextLike,
    onProgress?: (progress: number) => void,
  ): Promise<void> {
    if (!this.mistBuffer) {
      this.mistBuffer = createPinkNoiseBuffer(ctx, 4)
    }
    onProgress?.(1)
  }

  start(ctx: AudioContextLike, dest: AudioNodeLike): void {
    this.ctx = ctx
    if (!this.mistBuffer) {
      this.mistBuffer = createPinkNoiseBuffer(ctx, 4)
    }

    const now = ctx.currentTime
    const output = ctx.createGain()
    output.gain.setValueAtTime(0.85, now)
    output.connect(dest)
    this.nodes.push(output)

    const droneFilter = ctx.createBiquadFilter()
    droneFilter.type = 'lowpass'
    droneFilter.frequency.setValueAtTime(340, now)
    droneFilter.Q.setValueAtTime(0.707, now)
    droneFilter.connect(output)
    this.nodes.push(droneFilter)

    for (const voice of DRONE_VOICES) {
      const osc = ctx.createOscillator()
      osc.type = voice.type
      osc.frequency.setValueAtTime(voice.frequency, now)
      osc.detune.setValueAtTime(voice.detuneCents, now)

      const voiceGain = ctx.createGain()
      voiceGain.gain.setValueAtTime(voice.gain, now)

      osc.connect(voiceGain)
      voiceGain.connect(droneFilter)
      osc.start(now)

      this.oscillators.push(osc)
      this.nodes.push(osc, voiceGain)
    }

    const mistSource = ctx.createBufferSource()
    mistSource.buffer = this.mistBuffer
    mistSource.loop = true

    const mistFilter = ctx.createBiquadFilter()
    mistFilter.type = 'lowpass'
    mistFilter.frequency.setValueAtTime(450, now)
    mistFilter.Q.setValueAtTime(0.6, now)

    const lfo = ctx.createOscillator()
    lfo.type = 'sine'
    lfo.frequency.setValueAtTime(0.05, now)

    const lfoGain = ctx.createGain()
    lfoGain.gain.setValueAtTime(130, now)

    lfo.connect(lfoGain)
    lfoGain.connect(mistFilter.frequency)
    lfo.start(now)

    const mistGain = ctx.createGain()
    mistGain.gain.setValueAtTime(0.18, now)

    mistSource.connect(mistFilter)
    mistFilter.connect(mistGain)
    mistGain.connect(output)
    mistSource.start(now)

    this.bufferSource = mistSource
    this.oscillators.push(lfo)
    this.nodes.push(mistSource, mistFilter, lfo, lfoGain, mistGain)
  }

  stop(atTime?: number): void {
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

export function createDeepMistTrack(): TrackSource {
  return new DeepMistTrackSource()
}
