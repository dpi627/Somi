import { SPACIOUS_CHORD, type Score } from '../music/score'
import type { TrackSource } from '../trackSource'
import { ScoreTrackSource } from './scoreTrack'

/**
 * 月光潮汐 Moon Tide: E-flat major, 52 bpm. Spacious low piano and warm bells over a tide that rolls in for 4 seconds
 * and draws back for 6, six times a minute, so the listener can breathe with the sea.
 */
export const MOON_TIDE_SCORE: Score = {
  bpm: 52,
  beatsPerBar: 4,
  leftHand: SPACIOUS_CHORD,
  leftVoice: 'piano',
  melodyVoice: 'bell',
  seed: 303,
  warmth: 1.1,
  leftVel: 0.9,
  melodyVel: 0.8,
  bars: [
    { chord: [39, 46, 55, 62], melody: [[0.5, 70]] }, // Ebmaj7
    { chord: [44, 51, 55, 60], melody: [[1, 72], [2.5, 67]] }, // Abmaj7
    { chord: [36, 43, 51, 58], melody: [[1, 67]] }, // Cm7
    { chord: [46, 53, 58, 60], melody: [[0.5, 65], [2.5, 70]] }, // Bbsus2
    { chord: [39, 46, 55, 62], melody: [[1, 74]] }, // Ebmaj7
    { chord: [41, 48, 51, 56], melody: [[0.5, 72], [2, 68]] }, // Fm7
    { chord: [44, 51, 55, 60], melody: [[1, 67]] }, // Abmaj7
    { chord: [46, 53, 56, 58], melody: [[0.5, 65]] }, // Bb7sus
    { chord: [43, 50, 53, 58], melody: [[1, 70], [2.5, 65]] }, // Gm7
    { chord: [36, 46, 50, 51], melody: [[1, 63]] }, // Cm9
    { chord: [44, 51, 55, 60], melody: [[0.5, 67], [2, 72]] }, // Abmaj7
    { chord: [43, 51, 55, 58], melody: [[1, 70]] }, // Eb/G
    { chord: [41, 48, 51, 56], melody: [[0.5, 68], [2, 65]] }, // Fm7
    { chord: [44, 51, 58, 60], melody: [[1, 63]] }, // Abadd9
    { chord: [46, 51, 53, 58], melody: [[0.5, 65]] }, // Bbsus4
    { chord: [39, 46, 53, 55], melody: [[1, 67]] }, // Ebadd9
  ],
}

export function createMoonTideTrack(): TrackSource {
  return new ScoreTrackSource({
    id: 'moon-tide',
    score: MOON_TIDE_SCORE,
    trim: 0.78,
    drone: { midi: [27, 34], level: 0.035 },
    bed: [{ kind: 'tide', level: 1 }],
    hall: { duration: 4.2, wet: 0.45, lpHz: 1600 },
  })
}
