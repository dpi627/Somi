import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { REVEAL_FADE_MS } from './timings'
import { useAnimalReveal } from './useAnimalReveal'

describe('useAnimalReveal', () => {
  it('holds the tag while pressed, fades it once released, and lets it go after the fade', () => {
    const { result } = renderHook(() => useAnimalReveal())
    expect(result.current.reveal).toBeNull()

    act(() => result.current.hold('moon-tide'))
    expect(result.current.reveal).toEqual({ trackId: 'moon-tide', phase: 'held' })

    act(() => result.current.release())
    expect(result.current.reveal).toEqual({ trackId: 'moon-tide', phase: 'fading' })

    act(() => {
      vi.advanceTimersByTime(REVEAL_FADE_MS - 1)
    })
    expect(result.current.reveal?.phase).toBe('fading')
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(result.current.reveal).toBeNull()
  })

  it('brings a fading tag straight back when pressed again, and the old fade never clears it', () => {
    const { result } = renderHook(() => useAnimalReveal())
    act(() => result.current.hold('bamboo-rain'))
    act(() => result.current.release())
    act(() => {
      vi.advanceTimersByTime(REVEAL_FADE_MS / 2)
    })
    act(() => result.current.hold('bamboo-rain'))
    act(() => {
      vi.advanceTimersByTime(REVEAL_FADE_MS)
    })
    expect(result.current.reveal).toEqual({ trackId: 'bamboo-rain', phase: 'held' })
  })

  it('ignores a release with nothing held, and a second release while fading does not restart the fade', () => {
    const { result } = renderHook(() => useAnimalReveal())
    act(() => result.current.release())
    expect(result.current.reveal).toBeNull()

    act(() => result.current.hold('cloud-forest'))
    act(() => result.current.release())
    act(() => {
      vi.advanceTimersByTime(REVEAL_FADE_MS - 100)
    })
    act(() => result.current.release())
    act(() => {
      vi.advanceTimersByTime(100)
    })
    expect(result.current.reveal).toBeNull()
  })
})
