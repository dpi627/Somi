import type { TrackId } from '../../types/somi'
import type {
  AudioContextLike,
  AudioNodeLike,
  BiquadFilterNodeLike,
  GainNodeLike,
  OscillatorNodeLike,
} from '../audioContextFactory'
import { NatureBed, prepareBedBuffers, type BedLayerSpec } from '../beds/natureBeds'
import { createHall, feltBuffer, hasFeltBuffer } from '../music/instruments'
import { pianoPitches, type Score } from '../music/score'
import { ScoreScheduler } from '../music/scoreScheduler'
import { ARC_START, arcAt, type ArcState } from '../music/sleepArc'
import { yieldToMain } from '../music/yieldToMain'
import type { TrackSource, TrackStartOptions } from '../trackSource'

export interface ScoreTrackConfig {
  id: TrackId
  score: Score
  bed: readonly BedLayerSpec[]
  /** A very quiet sustained low pad under everything (MIDI pitches). */
  drone?: { midi: readonly number[]; level: number }
  hall?: { duration?: number; wet?: number; dry?: number; lpHz?: number }
  /** Level of the music bus into the hall. */
  musicLevel?: number
  /** Relative trim for the whole mix, to match the other pages when crossfading. */
  trim?: number
  /** Seeds the bed's randomness. */
  bedSeed?: number
}

const OUTPUT_LEVEL = 0.85
/** The first bar starts a moment after the track, so its notes are never scheduled in the past. */
const START_DELAY_SEC = 0.15
/** Bus parameters glide to each bar's arc state with this time constant. */
const ARC_GLIDE_SEC = 3

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

/**
 * A score through a hall over a nature bed. Sleep scores dissolve, work scores hold a steady pulse.
 */
export class ScoreTrackSource implements TrackSource {
  readonly id: TrackId
  private readonly config: ScoreTrackConfig

  private ctx: AudioContextLike | null = null
  private scheduler: ScoreScheduler | null = null
  private bed: NatureBed | null = null
  private drones: OscillatorNodeLike[] = []
  private nodes: AudioNodeLike[] = []
  private musicFilter: BiquadFilterNodeLike | null = null
  private musicGain: GainNodeLike | null = null
  private sessionStartedAt = 0
  private arcLengthSec: number | null = null
  private stopped = false

  constructor(config: ScoreTrackConfig) {
    this.id = config.id
    this.config = config
  }

  async prepare(ctx: AudioContextLike, onProgress?: (progress: number) => void): Promise<void> {
    const { score } = this.config
    const warmth = score.warmth ?? 1
    const pitches = pianoPitches(score)
    const total = pitches.length + 1
    prepareBedBuffers(ctx, this.config.bed.map((layer) => layer.kind))
    onProgress?.(1 / total)
    for (let i = 0; i < pitches.length; i += 1) {
      if (!hasFeltBuffer(ctx, pitches[i], score.seed, warmth)) {
        feltBuffer(ctx, pitches[i], score.seed, warmth)
        await yieldToMain()
      }
      onProgress?.((i + 2) / total)
    }
  }

  start(ctx: AudioContextLike, dest: AudioNodeLike, options: TrackStartOptions = {}): void {
    this.ctx = ctx
    this.stopped = false
    const now = ctx.currentTime
    this.sessionStartedAt = options.sessionStartedAt ?? now
    this.arcLengthSec = options.arcLengthSec ?? null
    const arc = this.arcAtTime(now)
    const musicLevel = this.config.musicLevel ?? 1

    const output = ctx.createGain()
    output.gain.setValueAtTime(0, now)
    output.gain.linearRampToValueAtTime(OUTPUT_LEVEL * (this.config.trim ?? 1), now + 0.04)
    output.connect(dest)

    const hall = createHall(ctx, { seed: this.config.score.seed, ...this.config.hall })
    hall.output.connect(output)

    const musicFilter = ctx.createBiquadFilter()
    musicFilter.type = 'lowpass'
    musicFilter.frequency.setValueAtTime(arc.lowpassHz, now)
    musicFilter.Q.setValueAtTime(0.6, now)
    const musicGain = ctx.createGain()
    musicGain.gain.setValueAtTime(arc.pianoGain * musicLevel, now)
    musicFilter.connect(musicGain)
    musicGain.connect(hall.input)

    this.nodes.push(output, musicFilter, musicGain, ...hall.nodes)
    this.musicFilter = musicFilter
    this.musicGain = musicGain

    if (this.config.drone) this.startDrone(ctx, output, now)

    const bed = new NatureBed(ctx, output, this.config.bed, this.config.bedSeed ?? this.config.score.seed)
    bed.start(now)
    this.bed = bed

    const scheduler = new ScoreScheduler({
      ctx,
      dest: musicFilter,
      score: this.config.score,
      getArc: (time) => this.arcAtTime(time),
      onBar: this.config.score.steady ? undefined : (barStart, barArc) => this.glideToArc(barStart, barArc),
      onScheduleAhead: (until) => bed.scheduleAhead(until),
    })
    scheduler.start(now + START_DELAY_SEC)
    this.scheduler = scheduler
  }

  setArcLength(seconds: number | null): void {
    this.arcLengthSec = seconds
  }

  stop(atTime?: number): void {
    if (this.stopped) return
    this.stopped = true
    const at = atTime ?? this.ctx?.currentTime ?? 0
    this.scheduler?.stop(at)
    this.bed?.stop(at)
    for (const osc of this.drones) {
      try {
        osc.stop(at)
      } catch {
        // Ignore oscillators that already stopped
      }
    }
  }

  dispose(): void {
    this.stop()
    this.scheduler?.dispose()
    this.bed?.dispose()
    for (const node of this.nodes) {
      try {
        node.disconnect()
      } catch {
        // Ignore nodes that are already disconnected
      }
    }
    this.scheduler = null
    this.bed = null
    this.drones = []
    this.nodes = []
    this.musicFilter = null
    this.musicGain = null
    this.ctx = null
  }

  private arcAtTime(time: number): ArcState {
    if (this.config.score.steady) return { ...ARC_START, progress: 0 }
    return arcAt(time - this.sessionStartedAt, this.arcLengthSec)
  }

  private glideToArc(at: number, arc: ArcState): void {
    const musicLevel = this.config.musicLevel ?? 1
    this.musicFilter?.frequency.setTargetAtTime(arc.lowpassHz, at, ARC_GLIDE_SEC)
    this.musicGain?.gain.setTargetAtTime(arc.pianoGain * musicLevel, at, ARC_GLIDE_SEC)
  }

  /** Two softly detuned sines per pitch through a dark low-pass: felt more than heard. */
  private startDrone(ctx: AudioContextLike, output: AudioNodeLike, now: number): void {
    const drone = this.config.drone!
    const lowpass = ctx.createBiquadFilter()
    lowpass.type = 'lowpass'
    lowpass.frequency.setValueAtTime(420, now)
    lowpass.Q.setValueAtTime(0.5, now)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(drone.level, now + 6)
    lowpass.connect(gain)
    gain.connect(output)
    this.nodes.push(lowpass, gain)
    for (const midi of drone.midi) {
      for (const cents of [-4, 4]) {
        const osc = ctx.createOscillator()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(midiToHz(midi), now)
        osc.detune.setValueAtTime(cents, now)
        osc.connect(lowpass)
        osc.start(now)
        this.drones.push(osc)
        this.nodes.push(osc)
      }
    }
  }
}
