/**
 * The sleep arc: over a listening session the music slows, thins, darkens and sinks under the nature bed, so the
 * melody stops asking for attention as the listener drifts off. Everything here is pure, so it is easy to test.
 */

/** With no sleep timer, the arc reaches its deepest state after this long and then holds there. */
export const DEFAULT_ARC_SEC = 25 * 60

/** Even a short timer gets at least this long to dissolve, so the change is never audible as a step. */
export const MIN_ARC_SEC = 5 * 60

export interface ArcState {
  /** 0 at the start of the session, 1 at the deepest state. */
  progress: number
  /** Tempo multiplier (1 = the score's bpm). */
  tempo: number
  /** Probability that a melody note is played (1 = every note). */
  melody: number
  /** Low-pass cutoff on the piano bus (Hz). */
  lowpassHz: number
  /** Linear gain of the piano bus relative to the nature bed. */
  pianoGain: number
}

export const ARC_START = { tempo: 1, melody: 1, lowpassHz: 1900, pianoGain: 1 } as const
export const ARC_DEEP = { tempo: 0.85, melody: 0.3, lowpassHz: 900, pianoGain: 0.5 } as const // 0.5 = -6 dB

/** The first minutes stay fully musical for a listener who is not sleepy yet: up to this long... */
export const ARC_HOLD_SEC = 3 * 60
/** ...but never more than this share of the arc, so a short timer still has room to dissolve. */
export const ARC_HOLD_SHARE = 0.15

/**
 * How far into the arc the session is, as a value from 0 to 1, given the seconds listened and the arc's length.
 *
 * Hold, then ease out. Nothing changes during the hold, so the opening is the score as written. After it the curve
 * is a quadratic ease-out: most of the change lands while the listener is still settling (half the glide's time
 * covers three quarters of the change), and the last stretch barely moves, so nothing shifts audibly once they are
 * drowsy. Returns 0 up to the end of the hold (and for negative time), exactly 1 from `arcLenSec` on, and never goes
 * down in between.
 */
export function arcProgress(elapsedSec: number, arcLenSec: number): number {
  if (!(arcLenSec > 0) || elapsedSec >= arcLenSec) return 1
  const hold = Math.min(ARC_HOLD_SEC, arcLenSec * ARC_HOLD_SHARE)
  if (!(elapsedSec > hold)) return 0
  const t = (elapsedSec - hold) / (arcLenSec - hold)
  return 1 - (1 - t) ** 2
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

/** The arc's state after `elapsedSec` of listening; `arcLenSec` null means no timer (DEFAULT_ARC_SEC). */
export function arcAt(elapsedSec: number, arcLenSec: number | null): ArcState {
  const length = arcLenSec ?? DEFAULT_ARC_SEC
  const p = Math.min(1, Math.max(0, arcProgress(Math.max(0, elapsedSec), length)))
  return {
    progress: p,
    tempo: lerp(ARC_START.tempo, ARC_DEEP.tempo, p),
    melody: lerp(ARC_START.melody, ARC_DEEP.melody, p),
    // cutoff and gain glide in log space, which is how the ear hears them
    lowpassHz: ARC_START.lowpassHz * Math.pow(ARC_DEEP.lowpassHz / ARC_START.lowpassHz, p),
    pianoGain: ARC_START.pianoGain * Math.pow(ARC_DEEP.pianoGain / ARC_START.pianoGain, p),
  }
}

/**
 * The arc length for a session: with a timer, the music is at its deepest when the final 60-second fade begins;
 * without one, DEFAULT_ARC_SEC.
 */
export function arcLengthForTimer(remainingSec: number | null, fadeWindowSec = 60): number | null {
  if (remainingSec === null) return null
  return Math.max(MIN_ARC_SEC, remainingSec - fadeWindowSec)
}
