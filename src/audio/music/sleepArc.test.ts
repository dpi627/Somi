import { describe, expect, it } from 'vitest'
import {
  ARC_DEEP,
  ARC_HOLD_SEC,
  ARC_START,
  DEFAULT_ARC_SEC,
  MIN_ARC_SEC,
  arcAt,
  arcLengthForTimer,
  arcProgress,
} from './sleepArc'

describe('sleep arc', () => {
  it('starts fully musical and ends at the deepest state', () => {
    const start = arcAt(0, 1200)
    expect(start.progress).toBe(0)
    expect(start.tempo).toBeCloseTo(ARC_START.tempo)
    expect(start.melody).toBeCloseTo(ARC_START.melody)
    expect(start.lowpassHz).toBeCloseTo(ARC_START.lowpassHz)
    expect(start.pianoGain).toBeCloseTo(ARC_START.pianoGain)

    const deep = arcAt(1200, 1200)
    expect(deep.progress).toBe(1)
    expect(deep.tempo).toBeCloseTo(ARC_DEEP.tempo)
    expect(deep.melody).toBeCloseTo(ARC_DEEP.melody)
    expect(deep.lowpassHz).toBeCloseTo(ARC_DEEP.lowpassHz)
    expect(deep.pianoGain).toBeCloseTo(ARC_DEEP.pianoGain)
  })

  it('never brightens, speeds up or gets louder as time passes, and holds after the end', () => {
    let previous = arcAt(0, 900)
    for (let t = 15; t <= 1800; t += 15) {
      const next = arcAt(t, 900)
      expect(next.progress).toBeGreaterThanOrEqual(previous.progress)
      expect(next.tempo).toBeLessThanOrEqual(previous.tempo + 1e-9)
      expect(next.melody).toBeLessThanOrEqual(previous.melody + 1e-9)
      expect(next.lowpassHz).toBeLessThanOrEqual(previous.lowpassHz + 1e-9)
      expect(next.pianoGain).toBeLessThanOrEqual(previous.pianoGain + 1e-9)
      previous = next
    }
    expect(arcAt(5000, 900)).toEqual(arcAt(900, 900))
  })

  it('keeps progress inside [0, 1] for any input, and treats negative time as the start', () => {
    for (const t of [-100, 0, 1, 599, 600, 601, 1e9]) {
      const p = arcProgress(t, 600)
      expect(p).toBeGreaterThanOrEqual(0)
      expect(p).toBeLessThanOrEqual(1)
    }
    expect(arcAt(-30, 600).progress).toBe(0)
    expect(arcProgress(600, 600)).toBe(1)
  })

  it('keeps the opening minutes exactly as written: up to 3 minutes, never more than 15% of the arc', () => {
    // a 29-minute arc (30-minute timer) holds the full 3 minutes
    expect(arcProgress(ARC_HOLD_SEC, 29 * 60)).toBe(0)
    expect(arcProgress(ARC_HOLD_SEC + 1, 29 * 60)).toBeGreaterThan(0)
    expect(arcAt(ARC_HOLD_SEC, 29 * 60)).toEqual(arcAt(0, 29 * 60))
    // the shortest arc holds only 15% of its 5 minutes, leaving room to dissolve
    expect(arcProgress(45, MIN_ARC_SEC)).toBe(0)
    expect(arcProgress(46, MIN_ARC_SEC)).toBeGreaterThan(0)
  })

  it('does most of its dissolving while the listener settles and barely moves near the end', () => {
    const length = 29 * 60
    const glide = length - ARC_HOLD_SEC
    // half the glide's time covers three quarters of the change
    expect(arcProgress(ARC_HOLD_SEC + glide / 2, length)).toBeCloseTo(0.75, 6)
    // the last quarter of the glide changes less than a tenth
    const lastQuarter = 1 - arcProgress(ARC_HOLD_SEC + glide * 0.75, length)
    expect(lastQuarter).toBeLessThan(0.1)
    // and it lands on 1 without a jump
    expect(1 - arcProgress(length - 1, length)).toBeLessThan(1e-5)
  })

  it('uses the default length without a timer and ends a timed arc where the final fade begins', () => {
    expect(arcAt(DEFAULT_ARC_SEC, null).progress).toBe(1)
    expect(arcLengthForTimer(null)).toBeNull()
    expect(arcLengthForTimer(30 * 60)).toBe(29 * 60)
    expect(arcLengthForTimer(4 * 60)).toBe(MIN_ARC_SEC)
  })
})
