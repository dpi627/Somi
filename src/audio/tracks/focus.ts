import type { TrackId } from '../../types/somi'
import { NatureBed, prepareBedBuffers } from '../beds/natureBeds'
import type { Accent, Score } from '../music/score'
import type { TrackSource, TrackSourceFactory } from '../trackSource'
import { ScoreTrackSource } from './scoreTrack'

// Forest cartridge: open fifths underpin a short square-wave call and response in A Dorian.
const GEEK_GROVE: Score = {
  steady: true,
  bpm: 108,
  beatsPerBar: 4,
  seed: 601,
  leftVoice: 'pulse',
  leftHand: { beats: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], tones: [0, 1, 2, 1, 0, 3, 2, 1] },
  melodyVoice: 'chip',
  bars: [
    { chord: [45, 52, 57, 60], melody: [[0.5, 64], [1, 69], [2, 71], [2.5, 72], [3.5, 67]] },
    { chord: [42, 50, 57, 62], melody: [[0, 66], [1.5, 62], [2, 64]] },
    { chord: [43, 50, 55, 59], melody: [[0.5, 62], [1, 67], [2, 69], [2.5, 71], [3.5, 66]] },
    { chord: [40, 47, 55, 59], melody: [[0, 64], [1, 59], [3, 62]] },
    { chord: [42, 50, 57, 60], melody: [[0, 66], [1.5, 69], [2.5, 72], [3, 71]] },
    { chord: [43, 50, 55, 59], melody: [[0.5, 67], [1, 62], [2.5, 66]] },
    { chord: [45, 52, 55, 59], melody: [[0, 64], [0.5, 67], [1.5, 69], [2.5, 71], [3, 67]] },
    { chord: [45, 52, 57, 60], melody: [[0, 69], [2.5, 60], [3.5, 64]] },
    { chord: [48, 55, 59, 64], melody: [[0, 72], [1, 67], [2.5, 71], [3, 67]] },
    { chord: [47, 55, 59, 62], melody: [[0.5, 67], [1, 71], [2, 62]] },
    { chord: [45, 52, 57, 60], melody: [[0, 60], [1, 64], [1.5, 67], [2.5, 69], [3, 64]] },
    { chord: [38, 45, 54, 60], melody: [[0.5, 62], [1, 66], [3, 64]] },
    { chord: [43, 50, 55, 59], melody: [[0, 67], [1, 71], [1.5, 74], [2.5, 69]] },
    { chord: [40, 47, 55, 59], melody: [[0, 67], [1, 64], [2, 62]] },
    { chord: [38, 45, 54, 60], melody: [[0.5, 66], [1, 69], [2.5, 64], [3, 62]] },
    { chord: [40, 47, 52, 55], melody: [[0, 59], [1.5, 62], [2, 64]] },
  ],
}

function kicks(beats: number[]): Accent[] {
  return Array.from({ length: 16 }, (_, bar) =>
    beats.map((beat): Accent => [bar, beat, 33]),
  ).flat()
}

// The keys lean behind the beat, with a small roll into each offbeat chord.
const LOFI_CAFE: Score = {
  steady: true,
  bpm: 78,
  beatsPerBar: 4,
  seed: 602,
  leftVoice: 'piano',
  warmth: 1.3,
  leftHand: { beats: [0, 0.59, 0.61, 0.63, 2.59, 2.61], tones: [0, 1, 2, 3, 1, 3] },
  melodyVoice: 'piano',
  accentVoice: 'kick',
  accents: kicks([0, 1.6, 3]),
  bars: [
    { chord: [41, 48, 56, 63], melody: [[1.6, 67], [2, 65], [3.6, 63]] },
    { chord: [46, 53, 56, 62], melody: [[1, 65], [2.6, 60]] },
    { chord: [39, 50, 55, 58], melody: [[0.6, 62], [1.6, 67], [3, 65]] },
    { chord: [43, 50, 58, 62], melody: [[0.6, 63]] },
    { chord: [44, 51, 55, 60], melody: [[1, 63], [1.6, 67], [3.6, 68]] },
    { chord: [43, 50, 53, 58], melody: [[1, 67], [2.6, 65]] },
    { chord: [36, 48, 55, 58], melody: [[0.6, 63], [2, 60]] },
    { chord: [36, 46, 52, 55], melody: [[2.6, 62]] },
    { chord: [41, 48, 56, 63], melody: [[1, 60], [2.6, 67], [3, 68]] },
    { chord: [46, 53, 56, 62], melody: [[0.6, 65], [2, 63], [3, 62]] },
    { chord: [43, 50, 58, 62], melody: [[1, 67], [1.6, 65]] },
    { chord: [36, 48, 55, 58], melody: [[0.6, 63], [3, 60]] },
    { chord: [44, 51, 55, 60], melody: [[0.6, 67], [2, 63], [3.6, 60]] },
    { chord: [46, 53, 56, 62], melody: [[1, 62], [2.6, 65]] },
    { chord: [39, 50, 55, 58], melody: [[1.6, 63], [2, 62], [3.6, 58]] },
    { chord: [39, 50, 55, 58], melody: [[0.6, 60]] },
  ],
}

// A four-on-the-floor synth groove. Octave bass answers the kick on the upbeats.
const ISLAND_FM: Score = {
  steady: true,
  bpm: 94,
  beatsPerBar: 4,
  seed: 603,
  leftVoice: 'pulse',
  leftHand: { beats: [0.5, 1.5, 2.5, 3.5], tones: [0, 2, 1, 3] },
  melodyVoice: 'synth',
  accentVoice: 'kick',
  accents: kicks([0, 1, 2, 3]),
  bars: [
    { chord: [38, 45, 50, 57], melody: [[0, 62], [1.5, 66], [3, 69]] },
    { chord: [40, 47, 52, 59], melody: [[0.5, 67], [2, 62]] },
    { chord: [35, 42, 47, 54], melody: [[0, 66], [2.5, 62]] },
    { chord: [33, 40, 45, 52], melody: [[1, 61], [3, 64]] },
    { chord: [31, 38, 43, 50], melody: [[0, 67], [2, 62], [3.5, 59]] },
    { chord: [33, 40, 45, 52], melody: [[1.5, 61], [3, 64]] },
    { chord: [35, 42, 47, 54], melody: [[0, 66], [1.5, 62], [3, 59]] },
    { chord: [35, 42, 47, 54], melody: [[2, 57]] },
    { chord: [31, 38, 43, 50], melody: [[0, 59], [2, 62], [3.5, 67]] },
    { chord: [38, 45, 50, 57], melody: [[0.5, 66], [2.5, 69]] },
    { chord: [40, 47, 52, 59], melody: [[0, 71], [2, 67]] },
    { chord: [35, 42, 47, 54], melody: [[1, 66], [3, 62]] },
    { chord: [31, 38, 43, 50], melody: [[0, 67], [1.5, 71], [3, 69]] },
    { chord: [40, 47, 52, 59], melody: [[0.5, 67], [2.5, 64]] },
    { chord: [33, 40, 45, 52], melody: [[0, 62], [2, 64], [3.5, 69]] },
    { chord: [33, 40, 45, 52], melody: [[1, 61]] },
  ],
}

const FIELD_NOTES: Score = {
  steady: true,
  bpm: 84,
  beatsPerBar: 3,
  seed: 605,
  leftVoice: 'harp',
  leftHand: { beats: [0, 0.5, 1, 1.5, 2.5], tones: [0, 1, 2, 3, 1] },
  melodyVoice: 'harp',
  bars: [
    { chord: [48, 55, 60, 64], melody: [[0.5, 72], [1.5, 67], [2, 69]] },
    { chord: [47, 55, 59, 62], melody: [[0, 67], [2, 62]] },
    { chord: [45, 52, 57, 60], melody: [[0, 64], [1, 69]] },
    { chord: [41, 48, 57, 60], melody: [[1.5, 65]] },
    { chord: [38, 45, 53, 60], melody: [[0, 62], [1, 65], [2, 69]] },
    { chord: [43, 50, 55, 59], melody: [[0.5, 67], [2, 71]] },
    { chord: [40, 48, 55, 60], melody: [[0, 72], [1, 67]] },
    { chord: [45, 52, 57, 60], melody: [[0.5, 64]] },
    { chord: [41, 48, 53, 57], melody: [[1, 60], [2, 65]] },
    { chord: [43, 50, 55, 59], melody: [[0, 67], [1.5, 71], [2, 69]] },
    { chord: [45, 52, 57, 60], melody: [[0, 72], [1, 69]] },
    { chord: [40, 47, 55, 59], melody: [[0.5, 67], [2, 64]] },
    { chord: [38, 45, 53, 60], melody: [[0.5, 65], [1, 69], [2, 72]] },
    { chord: [43, 50, 55, 59], melody: [[0, 71], [1.5, 67]] },
    { chord: [48, 55, 60, 64], melody: [[0.5, 64], [2, 62]] },
    { chord: [48, 55, 60, 64], melody: [[0, 60]] },
  ],
}

// Rain is entirely looped, so there is no instrument, convolver or scheduler to keep awake.
function rainRoom(): TrackSource {
  let bed: NatureBed | undefined
  return {
    id: 'bamboo-rain',
    async prepare(ctx, progress) {
      prepareBedBuffers(ctx, ['rain'])
      progress?.(1)
    },
    start(ctx, dest) {
      bed = new NatureBed(ctx, dest, [{ kind: 'rain', level: 1 }], 604)
      bed.start(ctx.currentTime)
    },
    stop(at) { bed?.stop(at ?? 0) },
    dispose() { bed?.dispose() },
  }
}

export const FOCUS_SOURCES: Record<TrackId, TrackSourceFactory> = {
  'cloud-forest': () => new ScoreTrackSource({
    id: 'cloud-forest', score: GEEK_GROVE, trim: 2.5,
    bed: [{ kind: 'wind', level: 0.4 }],
    hall: { duration: 0.7, wet: 0.16 },
  }),
  'firefly-creek': () => new ScoreTrackSource({
    id: 'firefly-creek', score: LOFI_CAFE,
    bed: [{ kind: 'creek', level: 0.22 }],
    hall: { duration: 1.2, wet: 0.24 },
  }),
  'moon-tide': () => new ScoreTrackSource({
    id: 'moon-tide', score: ISLAND_FM, trim: 2.35,
    bed: [{ kind: 'tide', level: 0.42 }],
    hall: { duration: 1.8, wet: 0.28 },
  }),
  'bamboo-rain': rainRoom,
  'starry-paddies': () => new ScoreTrackSource({
    id: 'starry-paddies', score: FIELD_NOTES, trim: 1.34,
    bed: [{ kind: 'wind', level: 0.65 }],
    hall: { duration: 2.4, wet: 0.32 },
  }),
}
