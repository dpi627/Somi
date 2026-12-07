import { describe, expect, it } from 'vitest'
import { revealOpacity } from './revealFade'
import { REVEAL_FADE_MS } from './timings'

// The contract any fade curve keeps, whatever its shape: these hold for a straight line, a hold-then-fade or an ease.
describe('revealOpacity', () => {
  it('starts whole at the release and is gone by the end of the fade', () => {
    expect(revealOpacity(0)).toBeCloseTo(1, 2)
    expect(revealOpacity(REVEAL_FADE_MS)).toBeCloseTo(0, 2)
    expect(revealOpacity(REVEAL_FADE_MS * 3)).toBeCloseTo(0, 2)
  })

  it('never brightens as time passes and stays between 0 and 1', () => {
    let previous = revealOpacity(-50)
    for (let ms = -50; ms <= REVEAL_FADE_MS + 200; ms += 10) {
      const opacity = revealOpacity(ms)
      expect(opacity).toBeGreaterThanOrEqual(0)
      expect(opacity).toBeLessThanOrEqual(1)
      expect(opacity).toBeLessThanOrEqual(previous + 1e-9)
      previous = opacity
    }
  })
})
