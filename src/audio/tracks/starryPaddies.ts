import type { Score } from '../music/score'
import type { TrackSource } from '../trackSource'
import { ScoreTrackSource } from './scoreTrack'

/**
 * 稻田星夜 Starry Paddies: a G major lullaby in 3/4 at 54 bpm. The sparsest record: a rocking felt-piano left hand,
 * a music-box melody, summer crickets and far frogs over the rice paddies.
 */
export const STARRY_PADDIES_SCORE: Score = {
  bpm: 54,
  beatsPerBar: 3,
  leftHand: { beats: [0, 1, 2], tones: [0, 1, 2] },
  leftVoice: 'piano',
  melodyVoice: 'bell',
  seed: 505,
  warmth: 1.1,
  leftVel: 0.85,
  melodyVel: 0.75,
  bars: [
    { chord: [43, 50, 55, 59], melody: [[0.5, 71], [1.5, 69]] }, // G
    { chord: [42, 50, 54, 57], melody: [[0, 69], [1, 66]] }, // D/F#
    { chord: [40, 47, 52, 55], melody: [[0.5, 67], [2, 64]] }, // Em
    { chord: [36, 43, 52, 59], melody: [[1, 64]] }, // Cmaj7
    { chord: [47, 50, 55, 59], melody: [[0.5, 62], [1.5, 67]] }, // G/B
    { chord: [45, 52, 55, 60], melody: [[0, 69], [1.5, 67]] }, // Am7
    { chord: [38, 45, 55, 57], melody: [[0.5, 67], [1.5, 69]] }, // Dsus4
    { chord: [38, 45, 54, 57], melody: [[1, 66]] }, // D
    { chord: [43, 50, 55, 59], melody: [[0.5, 71], [1.5, 74]] }, // G
    { chord: [47, 54, 59, 62], melody: [[0, 74], [1.5, 71]] }, // Bm
    { chord: [48, 55, 60, 64], melody: [[0.5, 72], [1.5, 67]] }, // C
    { chord: [38, 50, 55, 59], melody: [[1, 71]] }, // G/D
    { chord: [40, 47, 50, 55], melody: [[0.5, 67], [1.5, 64]] }, // Em7
    { chord: [45, 52, 59, 60], melody: [[0, 64], [1.5, 60]] }, // Am9
    { chord: [38, 45, 52, 57], melody: [[1, 62]] }, // Dsus2
    { chord: [43, 50, 57, 59], melody: [[1, 67]] }, // Gadd9
  ],
}

export function createStarryPaddiesTrack(): TrackSource {
  return new ScoreTrackSource({
    id: 'starry-paddies',
    score: STARRY_PADDIES_SCORE,
    bed: [
      { kind: 'crickets', level: 1 },
      { kind: 'frogs', level: 0.6 },
    ],
    hall: { duration: 3.8, wet: 0.4, lpHz: 1600 },
  })
}
