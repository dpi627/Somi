import { BROKEN_CHORD, type Score } from '../music/score'
import type { TrackSource } from '../trackSource'
import { ScoreTrackSource } from './scoreTrack'

/**
 * 螢火溪澗 Firefly Creek: D major with a pentatonic melody, 60 bpm. Harp plucks carry the broken chords, the felt
 * piano sings above, and a shallow-hill creek runs underneath with distant tree frogs and crickets.
 */
export const FIREFLY_CREEK_SCORE: Score = {
  bpm: 60,
  beatsPerBar: 4,
  leftHand: BROKEN_CHORD,
  leftVoice: 'harp',
  melodyVoice: 'piano',
  seed: 202,
  leftVel: 0.85,
  bars: [
    { chord: [38, 45, 54, 57], melody: [[0.5, 66], [2, 69]] }, // D
    { chord: [35, 47, 54, 57], melody: [[0, 71], [2.5, 69]] }, // Bm7
    { chord: [43, 50, 54, 59], melody: [[1, 66], [2.5, 64]] }, // Gmaj7
    { chord: [45, 52, 57, 59], melody: [[0, 64]] }, // Asus2
    { chord: [38, 45, 54, 57], melody: [[0.5, 62], [2, 66]] }, // D
    { chord: [42, 49, 52, 57], melody: [[0, 69], [2, 64]] }, // F#m7
    { chord: [43, 50, 57, 59], melody: [[1, 66], [2.5, 69]] }, // Gadd9
    { chord: [45, 52, 57, 61], melody: [[0, 64]] }, // A
    { chord: [47, 54, 59, 62], melody: [[0.5, 71], [2, 69]] }, // Bm
    { chord: [43, 50, 54, 59], melody: [[0, 66], [2.5, 64]] }, // Gmaj7
    { chord: [45, 50, 54, 57], melody: [[0.5, 62], [2, 57]] }, // D/A
    { chord: [40, 47, 50, 55], melody: [[0, 59], [2, 62]] }, // Em7
    { chord: [43, 50, 54, 59], melody: [[0.5, 66], [2, 64]] }, // Gmaj7
    { chord: [45, 50, 52, 57], melody: [[1, 62]] }, // Asus4
    { chord: [35, 47, 54, 57], melody: [[0, 59], [2, 57]] }, // Bm7
    { chord: [38, 45, 52, 54], melody: [[1, 62]] }, // Dadd9
  ],
}

export function createFireflyCreekTrack(): TrackSource {
  return new ScoreTrackSource({
    id: 'firefly-creek',
    score: FIREFLY_CREEK_SCORE,
    bed: [
      { kind: 'creek', level: 1 },
      { kind: 'frogs', level: 0.9 },
      { kind: 'crickets', level: 0.6 },
    ],
    hall: { duration: 3.2, wet: 0.36, lpHz: 1800 },
  })
}
