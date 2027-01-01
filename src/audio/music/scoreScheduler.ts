import type { AudioContextLike, AudioNodeLike } from '../audioContextFactory'
import { playBell, playFelt, playHarp, playSynth, type NoteHandle } from './instruments'
import type { Score, Voice } from './score'
import type { ArcState } from './sleepArc'

/** How far ahead notes are scheduled while the page is visible, and how often the scheduler wakes. */
export const VISIBLE_LOOKAHEAD_SEC = 0.6
/** Hidden pages get their timers throttled (about once a second or less), so schedule much further ahead. */
export const HIDDEN_LOOKAHEAD_SEC = 12
export const TICK_MS = 100

/** Level of each voice relative to the felt piano at the same velocity. */
const VOICE_GAIN: Record<Voice, number> = {
  piano: 1, harp: 0.75, bell: 0.5, chip: 0.36, pulse: 0.65, synth: 0.48, kick: 0.92,
}
const PHRASE_BARS = 8
/** The last beats of each 8-bar phrase stretch by up to this much: a breath. */
const PHRASE_STRETCH = 0.05

function mulberry32(seed: number): () => number {
  let a = seed >>> 0 || 0x9e3779b9
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function defaultIsHidden(): boolean {
  return typeof document !== 'undefined' && document.visibilityState === 'hidden'
}

export interface ScoreSchedulerOptions {
  ctx: AudioContextLike
  /** Where the voices play (the piano bus). */
  dest: AudioNodeLike
  score: Score
  /** The sleep arc at a context time. */
  getArc: (atTime: number) => ArcState
  /** Called once per bar as it is scheduled, to glide bus parameters with the arc. */
  onBar?: (barStart: number, arc: ArcState) => void
  /** Called on every tick with the time scheduled up to, so nature beds can schedule their own events. */
  onScheduleAhead?: (until: number) => void
  isHidden?: () => boolean
}

/**
 * Plays a score live with look-ahead scheduling: every tick it schedules the bars that start before
 * now + lookahead, humanised and varied per cycle, thinned and slowed by the sleep arc.
 */
export class ScoreScheduler {
  private readonly ctx: AudioContextLike
  private readonly dest: AudioNodeLike
  private readonly score: Score
  private readonly getArc: (atTime: number) => ArcState
  private readonly onBar?: (barStart: number, arc: ArcState) => void
  private readonly onScheduleAhead?: (until: number) => void
  private readonly isHidden: () => boolean
  private readonly rnd: () => number

  private handles: NoteHandle[] = []
  private timer: ReturnType<typeof setInterval> | null = null
  private barIndex = 0
  private nextBarAt = 0
  private running = false

  constructor(options: ScoreSchedulerOptions) {
    this.ctx = options.ctx
    this.dest = options.dest
    this.score = options.score
    this.getArc = options.getArc
    this.onBar = options.onBar
    this.onScheduleAhead = options.onScheduleAhead
    this.isHidden = options.isHidden ?? defaultIsHidden
    this.rnd = mulberry32(options.score.seed)
  }

  /** Notes scheduled and not yet finished. */
  get liveCount(): number {
    return this.handles.length
  }

  /** Index of the next bar to be scheduled (counts across cycles). */
  get scheduledBars(): number {
    return this.barIndex
  }

  start(at: number): void {
    if (this.running) return
    this.running = true
    this.barIndex = 0
    this.nextBarAt = at
    this.tick()
    this.timer = setInterval(() => this.tick(), TICK_MS)
  }

  /** Stops every scheduled note at `at` (notes that have not started yet never sound). */
  stop(at: number): void {
    this.running = false
    if (this.timer !== null) {
      clearInterval(this.timer)
      this.timer = null
    }
    for (const handle of this.handles) handle.stop(at)
  }

  dispose(): void {
    this.stop(this.ctx.currentTime)
    for (const handle of this.handles) handle.dispose()
    this.handles = []
  }

  /** Schedules everything due before now + lookahead. Public so tests can drive it. */
  tick(): void {
    if (!this.running) return
    const now = this.ctx.currentTime
    this.prune(now)
    // A stalled tab: pick up from now, never schedule in the past
    if (this.nextBarAt < now) this.nextBarAt = now + 0.05
    const until = now + (this.isHidden() ? HIDDEN_LOOKAHEAD_SEC : VISIBLE_LOOKAHEAD_SEC)
    while (this.nextBarAt < until) {
      this.nextBarAt += this.scheduleBar(this.nextBarAt)
      this.barIndex += 1
    }
    this.onScheduleAhead?.(until)
  }

  private prune(now: number): void {
    if (this.handles.length === 0) return
    const live: NoteHandle[] = []
    for (const handle of this.handles) {
      if (handle.endAt < now - 0.05) handle.dispose()
      else live.push(handle)
    }
    this.handles = live
  }

  /** Schedules one bar starting at `barStart`; returns its length in seconds. */
  private scheduleBar(barStart: number): number {
    const { score, rnd } = this
    const cycleLength = score.bars.length
    const barInCycle = this.barIndex % cycleLength
    const bar = score.bars[barInCycle]
    const cycle = Math.floor(this.barIndex / cycleLength)
    const arc = this.getArc(barStart)
    const beatSec = 60 / (score.bpm * arc.tempo)
    const beats = score.beatsPerBar
    const half = beats / 2
    const phraseEnd = !score.steady && this.barIndex % PHRASE_BARS === PHRASE_BARS - 1
    const stretch = (beat: number) => (phraseEnd ? Math.max(0, beat - half) * PHRASE_STRETCH : 0)
    const at = (beat: number) => barStart + beatSec * (beat + stretch(beat))

    this.onBar?.(barStart, arc)

    // Left hand: the broken chord, thinned every third cycle and as the arc deepens
    const pattern = score.leftHand
    const thin = !score.steady && cycle % 3 === 2
    const innerKeep = 1 - 0.45 * arc.progress
    const leftVel = score.leftVel ?? 1
    pattern.beats.forEach((beat, i) => {
      const tone = pattern.tones[i]
      const midi = bar.chord[tone]
      if (midi === undefined) return
      const isBass = tone === 0
      if (thin && i % 2 === 1) return
      if (!score.steady && i >= pattern.beats.length - 2 && rnd() < 0.3) return
      if (!isBass && rnd() > innerKeep) return
      const vel = (isBass ? 0.3 : 0.165) * leftVel * (0.9 + rnd() * 0.2)
      const when = score.steady ? at(beat) : at(beat) + (rnd() * 2 - 1) * 0.0175 * beatSec
      const pan = isBass ? -0.2 : -0.25 + tone * 0.14
      this.play(score.leftVoice, midi, when, vel, pan, isBass ? 2.4 : 1.8)
    })

    // Right hand: the written melody, sparser from the second cycle on and as the arc deepens
    const melodyVel = score.melodyVel ?? 1
    const quieter = cycle % 2 === 1 ? 0.85 : 1
    ;(bar.melody ?? []).forEach(([beat, midi, written], i) => {
      if (i > 0 && cycle >= 1 && rnd() < 0.22) return
      if (rnd() > arc.melody) return
      const vel = (written ?? 0.24) * melodyVel * (0.65 + rnd() * 0.35) * quieter * (0.9 + rnd() * 0.2)
      const when = at(beat) + (0.015 + (rnd() * 2 - 1) * 0.02) * beatSec
      this.play(score.melodyVoice, midi, when, vel, 0.15, 3)
    })

    // Accents: a second voice now and then
    if (score.accents && score.accentVoice) {
      for (const [accentBar, beat, midi] of score.accents) {
        if (accentBar !== barInCycle || rnd() > arc.melody) continue
        const vel = 0.16 * (0.85 + rnd() * 0.3)
        const pan = score.accentVoice === 'kick' ? 0 : 0.3 - rnd() * 0.6
        this.play(score.accentVoice, midi, at(beat), vel, pan, 1.2)
      }
    }

    return beatSec * (beats + (phraseEnd ? half * PHRASE_STRETCH : 0))
  }

  private play(voice: Voice, midi: number, when: number, vel: number, pan: number, dur: number): void {
    const level = vel * VOICE_GAIN[voice]
    const { ctx, dest, score } = this
    let handle: NoteHandle
    if (voice === 'piano') {
      handle = playFelt(ctx, dest, midi, when, { vel: level, pan, seed: score.seed, warmth: score.warmth ?? 1 })
    } else if (voice === 'harp') {
      handle = playHarp(ctx, dest, midi, when, { vel: level, pan, dur })
    } else if (voice === 'bell') {
      handle = playBell(ctx, dest, midi, when, { vel: level, pan, dur: dur + 0.6 })
    } else {
      handle = playSynth(ctx, dest, voice, midi, when, { vel: level, pan })
    }
    this.handles.push(handle)
  }
}
