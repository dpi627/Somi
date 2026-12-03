import { describe, expect, it } from 'vitest'
import { clamp01, hexToRgba } from './colorAndMath'

describe('colorAndMath', () => {
  it('clamps finite numbers to [0, 1] and defaults non-finite inputs to 0', () => {
    expect(clamp01(-0.5)).toBe(0)
    expect(clamp01(0)).toBe(0)
    expect(clamp01(0.42)).toBe(0.42)
    expect(clamp01(1)).toBe(1)
    expect(clamp01(1.5)).toBe(1)
    expect(clamp01(Number.NaN)).toBe(0)
    expect(clamp01(Number.POSITIVE_INFINITY)).toBe(0)
    expect(clamp01(Number.NEGATIVE_INFINITY)).toBe(0)
  })

  it('converts 6-digit hex colors with clamped alpha to rgba strings and falls back safely', () => {
    expect(hexToRgba('#C9A97E', 0.14)).toBe('rgba(201, 169, 126, 0.14)')
    expect(hexToRgba('7B8CDE', 0.4)).toBe('rgba(123, 140, 222, 0.4)')
    expect(hexToRgba('#7FA99B', 1.5)).toBe('rgba(127, 169, 155, 1)')
    expect(hexToRgba('invalid', 0.35)).toBe('rgba(201, 169, 126, 0.35)')
  })
})
