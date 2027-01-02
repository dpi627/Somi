import { clamp01 } from '../utils/colorAndMath'

export const mix = (from: number, to: number, u: number) => from + (to - from) * u

/** Starts and stops gently. */
export const smooth = (u: number) => u * u * (3 - 2 * u)

/** Arrives a little past the mark and settles back. */
export const spring = (u: number) => 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2

/** The part of 0–1 that lies between two marks, stretched to run from 0 to 1 itself. */
export const stretch = (u: number, from: number, to: number) => clamp01((u - from) / (to - from))

/** Moves a value steadily towards its target, taking `seconds` for the whole way from 0 to 1. */
export function towards(value: number, target: number, dt: number, seconds: number): number {
  const step = dt / seconds
  return value < target ? Math.min(target, value + step) : Math.max(target, value - step)
}
