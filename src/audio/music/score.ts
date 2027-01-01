/**
 * A written score, played by the felt-piano kit. Composition follows the papercraft sound guide (section 8): one chord
 * per bar as [bass, t1, t2, t3] broken by the left hand, 1-3 melody notes per bar, slow tempo, and variation per
 * cycle instead of a random-walk melody.
 */

export type SynthVoice = 'chip' | 'pulse' | 'synth' | 'kick'
export type Voice = 'piano' | 'harp' | 'bell' | SynthVoice

/** [beat within the bar, MIDI pitch, optional velocity]. */
export type MelodyNote = readonly [beat: number, midi: number, vel?: number]

export interface ScoreBar {
  /** [bass, tone 1, tone 2, tone 3] as MIDI pitches. */
  chord: readonly number[]
  melody?: readonly MelodyNote[]
}

/** Which chord tone the left hand plays on which beat. */
export interface LeftHandPattern {
  beats: readonly number[]
  tones: readonly number[]
}

/** [bar index within the cycle, beat, MIDI pitch]: a rare second voice (a kalimba, a music box). */
export type Accent = readonly [bar: number, beat: number, midi: number]

export interface Score {
  bpm: number
  /** Hold a constant pulse and full accompaniment throughout work sessions. */
  steady?: boolean
  beatsPerBar: number
  bars: readonly ScoreBar[]
  leftHand: LeftHandPattern
  leftVoice: Voice
  melodyVoice: Voice
  accents?: readonly Accent[]
  accentVoice?: Voice
  /** Seeds the humanisation, so two cycles never sound the same but a session is reproducible. */
  seed: number
  /** Felt warmth: above 1 is darker. */
  warmth?: number
  leftVel?: number
  melodyVel?: number
}

/** Up and back across the chord: beats 0, 0.5, 1, 1.5, 2.5, 3.5 on tones 0, 1, 2, 3, 2, 1. */
export const BROKEN_CHORD: LeftHandPattern = {
  beats: [0, 0.5, 1, 1.5, 2.5, 3.5],
  tones: [0, 1, 2, 3, 2, 1],
}

/** A slow rocking pattern for spacious pieces: bass, then two upper tones. */
export const SPACIOUS_CHORD: LeftHandPattern = {
  beats: [0, 1, 2],
  tones: [0, 2, 3],
}

/** Every pitch a piano voice of this score plays, so it can be synthesised before playback. */
export function pianoPitches(score: Score): number[] {
  const pitches = new Set<number>()
  if (score.leftVoice === 'piano') {
    for (const bar of score.bars) {
      for (const tone of score.leftHand.tones) {
        const midi = bar.chord[tone]
        if (midi !== undefined) pitches.add(midi)
      }
    }
  }
  if (score.melodyVoice === 'piano') {
    for (const bar of score.bars) {
      for (const [, midi] of bar.melody ?? []) pitches.add(midi)
    }
  }
  if (score.accentVoice === 'piano') {
    for (const [, , midi] of score.accents ?? []) pitches.add(midi)
  }
  return [...pitches].sort((a, b) => a - b)
}
