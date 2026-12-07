// How the lights of the bokeh layer move, as plain functions of a seed and a clock (no three, so they are tested on
// their own). The world evaluates them every frame for a few dozen points. Under reduced motion its clock stops: the
// dust hangs still where it is and every star holds one steady brightness.

const TAU = Math.PI * 2

/** A repeatable value in [0, 1) for a seed: each light draws its own phases and periods from it. */
export function hash01(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

/** The bokeh's own clock: it runs with the frames, and stands still while the reader asks for reduced motion. */
export function advanceBokehClock(clock: number, dt: number, reducedMotion: boolean): number {
  return reducedMotion ? clock : clock + Math.max(0, dt)
}

export interface Drift {
  x: number
  y: number
  z: number
}

/**
 * How far a dust mote has wandered from its home at time `t`, in world units: slow loops a couple of units wide
 * (periods of 25-60 s, so about 0.2 units a second, the pace of dust in a still room), never a straight line.
 */
export function moteDrift(seed: number, t: number, out: Drift = { x: 0, y: 0, z: 0 }): Drift {
  const period = (k: number) => 25 + 35 * hash01(seed + k)
  const wave = (k: number, amplitude: number) => amplitude * Math.sin((t / period(k)) * TAU + hash01(seed + k + 50) * TAU)
  out.x = wave(1, 1.4) + wave(2, 0.5)
  out.y = wave(3, 0.8) + wave(4, 0.3)
  out.z = wave(5, 1.1) + wave(6, 0.4)
  return out
}

/** A dust mote is a fleck that turns as it drifts: now and then a face catches the moon. 0.35 .. 1. */
export function moteGlint(seed: number, t: number): number {
  const phase = hash01(seed + 90) * TAU
  const s = Math.max(0, Math.sin((t / (6 + 8 * hash01(seed + 91))) * TAU + phase))
  return 0.35 + 0.65 * s * s * s
}

/**
 * A star's brightness against its own full brightness at time `t`, for the star `seed`. The stars are melted into
 * soft discs at the top of the frame, in the corner of the eye of someone trying to fall asleep.
 *
 * Contract (bokehMotion.test.ts): always within [0.5, 1], and smooth in `t` (no jumps between frames).
 */
export function starTwinkle(seed: number, t: number): number {
  // TODO(you): shape the twinkle. Placeholder: one slow sine per star, its period and phase drawn from the seed.
  const period = 3 + 4 * hash01(seed + 7)
  const phase = hash01(seed + 8) * TAU
  return 0.8 + 0.2 * Math.sin((t / period) * TAU + phase)
}
