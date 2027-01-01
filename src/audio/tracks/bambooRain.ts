import { BROKEN_CHORD, type Score } from '../music/score'
import type { TrackSource } from '../trackSource'
import { ScoreTrackSource } from './scoreTrack'

/**
 * 竹林夜雨 Bamboo Rain: A minor turning to C major over 16 bars, 58 bpm. Felt piano under rain on bamboo leaves
 * and drips from the eaves, with a kalimba-like pluck every other bar.
 */
export const BAMBOO_RAIN_SCORE: Score = {
  bpm: 58,
  beatsPerBar: 4,
  leftHand: BROKEN_CHORD,
  leftVoice: 'piano',
  melodyVoice: 'piano',
  accentVoice: 'harp',
  seed: 404,
  bars: [
    { chord: [33, 40, 48, 52], melody: [[0.5, 64], [2, 67]] }, // Am
    { chord: [29, 41, 45, 52], melody: [[0, 69], [2.5, 64]] }, // Fmaj7
    { chord: [31, 43, 52, 55], melody: [[1, 62], [2.5, 64]] }, // C/G
    { chord: [40, 47, 50, 55], melody: [[0, 62], [2, 59]] }, // Em7
    { chord: [33, 40, 48, 52], melody: [[0.5, 60], [2, 64]] }, // Am
    { chord: [38, 45, 48, 53], melody: [[0, 65], [2, 62]] }, // Dm7
    { chord: [41, 48, 52, 57], melody: [[1, 64], [2.5, 60]] }, // Fmaj7
    { chord: [40, 47, 52, 57], melody: [[0, 59]] }, // Esus4
    { chord: [36, 43, 52, 55], melody: [[0.5, 64], [2, 67]] }, // C
    { chord: [35, 43, 50, 55], melody: [[0, 67], [2, 62]] }, // G/B
    { chord: [33, 45, 52, 55], melody: [[1, 64], [2.5, 67]] }, // Am7
    { chord: [29, 41, 45, 52], melody: [[0, 69], [2, 64]] }, // Fmaj7
    { chord: [40, 48, 52, 55], melody: [[0.5, 67], [2, 72]] }, // C/E
    { chord: [38, 45, 52, 53], melody: [[0, 69], [2.5, 65]] }, // Dm9
    { chord: [43, 50, 55, 60], melody: [[1, 67], [2.5, 62]] }, // Gsus4
    { chord: [36, 43, 50, 52], melody: [[1, 64]] }, // Cadd9
  ],
  accents: [
    [1, 3, 76],
    [3, 3, 72],
    [5, 3, 74],
    [7, 3, 71],
    [9, 3, 79],
    [11, 3, 76],
    [13, 3, 74],
    [15, 3, 72],
  ],
}

export function createBambooRainTrack(): TrackSource {
  return new ScoreTrackSource({
    id: 'bamboo-rain',
    score: BAMBOO_RAIN_SCORE,
    trim: 0.62,
    bed: [
      { kind: 'rain', level: 1 },
      { kind: 'drips', level: 1 },
    ],
    hall: { duration: 3.4, wet: 0.38, lpHz: 1700 },
  })
}
