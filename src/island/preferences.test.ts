import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ISLAND_KEY, readIsland, resolveIsland, useIsland } from './preferences'

describe('island preferences', () => {
  it('rejects inherited keys, invalid types and duplicate stars without discarding valid fields', () => {
    localStorage.setItem(
      ISLAND_KEY,
      JSON.stringify({
        friend: 'constructor',
        gender: ['girl'],
        light: '__proto__',
        mode: 'focus',
        season: 'summer',
        stamps: ['moon-tide', 'unknown', 'moon-tide', 3, 'toString', 'cloud-forest', null],
      }),
    )
    expect(readIsland()).toEqual({
      friend: 'bunny',
      gender: 'neutral',
      light: 'day',
      mode: 'focus',
      season: 'summer',
      stamps: ['moon-tide', 'cloud-forest'],
    })
  })

  it('keeps changes for this session when browser storage cannot be accessed', () => {
    const unavailable = () => {
      throw new DOMException('Storage disabled', 'SecurityError')
    }
    const read = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(unavailable)
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(unavailable)
    try {
      const { result } = renderHook(useIsland)
      act(() => {
        result.current.update({ mode: 'focus', friend: 'pup' })
        result.current.collect('bamboo-rain')
      })
      expect(result.current.prefs).toMatchObject({ mode: 'focus', friend: 'pup', stamps: ['bamboo-rain'] })
      expect(write).toHaveBeenCalledWith(ISLAND_KEY, expect.any(String))
    } finally {
      read.mockRestore()
      write.mockRestore()
    }
  })

  it.each([
    [2, 5, 'winter', 'night'],
    [3, 6, 'spring', 'day'],
    [5, 15, 'spring', 'day'],
    [6, 16, 'summer', 'dusk'],
    [8, 18, 'summer', 'dusk'],
    [9, 19, 'autumn', 'night'],
    [11, 23, 'autumn', 'night'],
    [12, 0, 'winter', 'night'],
  ] as const)('uses local time for month %i and hour %i', (month, hour, season, light) => {
    const date = new Date(2026, month - 1, 1, hour)
    const prefs = { ...readIsland(), season: 'auto', light: 'auto' } as const
    expect(resolveIsland(prefs, date)).toMatchObject({ season, light })
  })
})
