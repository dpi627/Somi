/**
 * The breathing rhythm Somi guides towards: 4 s in, 6 s out (6 breaths a minute). The sleeping animal's chest,
 * the tide and the wind all swell on this one cycle, so what you see and what you hear move together.
 */
export const BREATH = {
  inhaleSec: 4,
  exhaleSec: 6,
} as const

export const BREATH_CYCLE_SEC = BREATH.inhaleSec + BREATH.exhaleSec
