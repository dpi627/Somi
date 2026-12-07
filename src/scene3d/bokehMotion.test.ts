import { describe, expect, it } from 'vitest'
import { advanceBokehClock, hash01, moteDrift, moteGlint, starTwinkle } from './bokehMotion'

describe('advanceBokehClock', () => {
  it('runs with the frames', () => {
    expect(advanceBokehClock(10, 0.016, false)).toBeCloseTo(10.016, 6)
  })

  it('stands still under reduced motion, so the dust is frozen and the stars stop twinkling', () => {
    let clock = 4.2
    for (let i = 0; i < 120; i += 1) clock = advanceBokehClock(clock, 0.016, true)
    expect(clock).toBe(4.2)
    expect(moteDrift(3, clock)).toEqual(moteDrift(3, 4.2))
    expect(starTwinkle(3, clock)).toBe(starTwinkle(3, 4.2))
  })
})

describe('hash01', () => {
  it('is repeatable and stays in [0, 1)', () => {
    for (let seed = 0; seed < 200; seed += 1) {
      const h = hash01(seed)
      expect(h).toBe(hash01(seed))
      expect(h).toBeGreaterThanOrEqual(0)
      expect(h).toBeLessThan(1)
    }
  })
})

describe('moteDrift', () => {
  it('wanders a couple of units at most, at the pace of dust in a still room', () => {
    const a = { x: 0, y: 0, z: 0 }
    const b = { x: 0, y: 0, z: 0 }
    for (let seed = 0; seed < 40; seed += 1) {
      for (let t = 0; t < 120; t += 0.5) {
        moteDrift(seed, t, a)
        moteDrift(seed, t + 0.5, b)
        expect(Math.hypot(a.x, a.y, a.z)).toBeLessThan(3.2)
        // under ~0.7 units a second, whatever the seed
        expect(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / 0.5).toBeLessThan(0.7)
      }
    }
  })
})

// The contract any twinkle keeps, whatever its shape (a sine, a sum of sines, rare glints)
describe('starTwinkle', () => {
  it('stays within [0.5, 1]', () => {
    for (let seed = 0; seed < 40; seed += 1) {
      for (let t = 0; t < 60; t += 0.05) {
        const k = starTwinkle(seed, t)
        expect(k).toBeGreaterThanOrEqual(0.5)
        expect(k).toBeLessThanOrEqual(1)
      }
    }
  })

  it('changes smoothly from frame to frame', () => {
    for (let seed = 0; seed < 40; seed += 1) {
      for (let t = 0; t < 60; t += 1 / 60) {
        expect(Math.abs(starTwinkle(seed, t + 1 / 60) - starTwinkle(seed, t))).toBeLessThan(0.05)
      }
    }
  })
})

describe('moteGlint', () => {
  it('never goes fully dark and never exceeds full brightness', () => {
    for (let t = 0; t < 30; t += 0.1) {
      const k = moteGlint(5, t)
      expect(k).toBeGreaterThanOrEqual(0.35)
      expect(k).toBeLessThanOrEqual(1)
    }
  })
})
