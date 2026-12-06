// Types for the parts of the vendored papercraft paper-motion.js that Somi uses.

export function smootherstep(e0: number, e1: number, x: number): number

/** Damped spring, sub-stepped at 240 Hz. */
export class Spring {
  constructor(options?: { value?: number; hz?: number; zeta?: number })
  x: number
  v: number
  target: number
  hz: number
  zeta: number
  step(dt: number): number
  set(target: number): void
  reset(x?: number): this
  readonly p: number
  readonly settled: boolean
}

/** The paper flap: 0 = flat, 1 = upright (rises with overshoot and a quiver, falls softly). */
export class FlapSpring {
  constructor(options?: { p?: number; size?: number; jitter?: number; quiverJitter?: number })
  p: number
  v: number
  target: number
  atRest: boolean
  step(dt: number): number
  set(target: number): void
  reset(p?: number): this
}

export function windSway(
  t: number,
  x: number,
  z: number,
  options?: { amp?: number; hz?: number; phase?: number; dir?: number; heroHeight?: number },
): number
