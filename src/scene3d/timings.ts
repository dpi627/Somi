// Timings shared by the React state machines and the three.js world, so the two stay in step.

/** A page turn: the leaf lifts over the spine in this long. */
export const PAGE_TURN_MS = 1120
/** Half-way through the turn the spread under the leaf becomes the next scene (`data-scene` changes here). */
export const PAGE_FOLD_MS = 560

/** The book shuts: the scene folds down, the cover turns over and the clasp comes round to hold it. */
export const COVER_CLOSE_MS = 1300
/** The cover lies open again and the scene starts to rise: the player comes back. */
export const COVER_REVEAL_MS = 800
/** The opening is over and the cover hotspot is removed. */
export const COVER_OPEN_MS = 1600

/** The shut book shakes for this long, light and gold dust escaping from its pages. */
export const SHAKE_MS = 1500
/** The whole stir: the shake, then the friend on the cover looks about a little longer and dozes off again. */
export const STIR_MS = SHAKE_MS + 1300
/** The book only stirs after this long without a pointer or key from the reader. */
export const STIR_IDLE_MS = 3000
/** `nextStirDelay` stays inside this range. With the stir itself that makes one every 5 to 9 seconds. */
export const STIR_DELAY_MIN_MS = 2200
export const STIR_DELAY_MAX_MS = 6200

/** Changing to the work album: eyes open, up on its feet, laptop out. */
export const WAKE_MS = 1000
/** And back to sleep, in less of a hurry. */
export const DOZE_MS = 1800

/** The paper tag beside a pressed animal fades out over this long after the finger lifts. */
export const REVEAL_FADE_MS = 1500
