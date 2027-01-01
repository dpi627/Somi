import { BROKEN_CHORD, type Score } from '../music/score'
import type { TrackSource } from '../trackSource'
import { ScoreTrackSource } from './scoreTrack'

/**
 * 雲海檜林 Cloud Forest: F major, 56 bpm. A descending, warm progression on the felt piano over a low drone and the
 * breathing wind of the Alishan cedars. The darkest, most enveloping record, for a busy mind.
 */
export const CLOUD_FOREST_SCORE: Score = {
  bpm: 56,
  beatsPerBar: 4,
  leftHand: BROKEN_CHORD,
  leftVoice: 'piano',
  melodyVoice: 'piano',
  seed: 101,
  warmth: 1.15,
  bars: [
    { chord: [41, 48, 57, 60], melody: [[0.5, 65], [2, 69]] }, // F
    { chord: [40, 48, 55, 60], melody: [[0, 67], [2.5, 64]] }, // C/E
    { chord: [38, 45, 53, 57], melody: [[0.5, 65], [2, 62]] }, // Dm
    { chord: [34, 46, 53, 57], melody: [[1, 62], [2.5, 60]] }, // Bbmaj7
    { chord: [45, 48, 53, 57], melody: [[0.5, 60], [2, 65]] }, // F/A
    { chord: [43, 50, 53, 58], melody: [[0, 67], [2, 65], [3, 62]] }, // Gm7
    { chord: [36, 48, 53, 55], melody: [[1, 65]] }, // Csus4
    { chord: [36, 48, 52, 55], melody: [[0, 64], [2.5, 67]] }, // C
    { chord: [41, 48, 57, 60], melody: [[0.5, 69], [2, 72]] }, // F
    { chord: [45, 52, 57, 60], melody: [[0, 69], [2, 67]] }, // Am
    { chord: [46, 53, 58, 62], melody: [[0.5, 65], [2, 62]] }, // Bb
    { chord: [36, 48, 53, 57], melody: [[0, 60], [2, 65]] }, // F/C
    { chord: [38, 45, 53, 60], melody: [[0.5, 64], [2, 62]] }, // Dm7
    { chord: [43, 50, 53, 58], melody: [[0, 62], [2, 58]] }, // Gm7
    { chord: [34, 46, 53, 57], melody: [[1, 60], [2.5, 57]] }, // Bbmaj7
    { chord: [41, 48, 55, 57], melody: [[0.5, 55], [2, 53]] }, // Fadd9
  ],
}

export function createCloudForestTrack(): TrackSource {
  return new ScoreTrackSource({
    id: 'cloud-forest',
    score: CLOUD_FOREST_SCORE,
    trim: 0.72,
    drone: { midi: [29, 36], level: 0.05 },
    bed: [{ kind: 'wind', level: 1 }],
    hall: { duration: 4, wet: 0.42, lpHz: 1500 },
  })
}
