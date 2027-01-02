import { describe, expect, it } from 'vitest'
import { smooth, spring, stretch, towards } from './easing'

describe('easing', () => {
  it('starts at 0 and ends at 1', () => {
    for (const ease of [smooth, spring]) {
      expect(ease(0)).toBeCloseTo(0)
      expect(ease(1)).toBe(1)
    }
    expect(Math.max(...[0.6, 0.7, 0.8].map(spring))).toBeGreaterThan(1)
  })

  it('reads one part of a longer timeline', () => {
    expect([0, 0.2, 0.5, 0.8, 1].map((u) => stretch(u, 0.2, 0.8))).toEqual([0, 0, expect.closeTo(0.5), 1, 1])
  })

  it('walks to its target at a steady pace without overshooting, and turns round wherever it is', () => {
    let value = towards(0, 1, 0.25, 1)
    expect(value).toBe(0.25)
    value = towards(value, 0, 0.1, 1)
    expect(value).toBeCloseTo(0.15)
    expect(towards(value, 0, 5, 1)).toBe(0)
    expect(towards(0.4, 0.4, 0.1, 1)).toBe(0.4)
  })

  it('arrives at once when given no time to travel, as under reduced motion', () => {
    expect(towards(0, 1, Infinity, 1)).toBe(1)
    expect(towards(1, 0, Infinity, 1)).toBe(0)
  })
})
