import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { TrackId } from '../types/somi'
import { REVEAL_FADE_MS } from './timings'
import { useAnimalReveal } from './useAnimalReveal'

const renderReveal = (sceneId: TrackId = 'moon-tide') =>
  renderHook(({ scene }) => useAnimalReveal(scene), { initialProps: { scene: sceneId } })

describe('useAnimalReveal', () => {
  it('stands the tag up on a tap and keeps it up, fades it on the next tap, then lets it go', () => {
    const { result } = renderReveal()
    expect(result.current.reveal).toBeNull()

    act(() => result.current.toggle('moon-tide'))
    expect(result.current.reveal).toEqual({ trackId: 'moon-tide', phase: 'shown' })
    act(() => {
      vi.advanceTimersByTime(60_000)
    })
    expect(result.current.reveal?.phase).toBe('shown')

    act(() => result.current.toggle('moon-tide'))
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

  it('brings a fading tag straight back on a tap, and the old fade never clears it', () => {
    const { result } = renderReveal('bamboo-rain')
    act(() => result.current.toggle('bamboo-rain'))
    act(() => result.current.toggle('bamboo-rain'))
    act(() => {
      vi.advanceTimersByTime(REVEAL_FADE_MS / 2)
    })
    act(() => result.current.toggle('bamboo-rain'))
    act(() => {
      vi.advanceTimersByTime(REVEAL_FADE_MS)
    })
    expect(result.current.reveal).toEqual({ trackId: 'bamboo-rain', phase: 'shown' })
  })

  it('takes the tag away at once when cleared (the book closing)', () => {
    const { result } = renderReveal()
    act(() => result.current.toggle('moon-tide'))
    act(() => result.current.clear())
    expect(result.current.reveal).toBeNull()
    act(() => {
      vi.advanceTimersByTime(REVEAL_FADE_MS)
    })
    expect(result.current.reveal).toBeNull()
  })

  it('asks revealAfterTurn what is left of a shown tag once the page turns to another record', () => {
    const { result, rerender } = renderReveal('moon-tide')
    act(() => result.current.toggle('moon-tide'))
    rerender({ scene: 'bamboo-rain' })
    // whatever the policy, the old record's tag is never shown standing over the new spread
    expect(result.current.reveal === null || result.current.reveal.trackId === 'bamboo-rain' || result.current.reveal.phase === 'fading').toBe(true)
  })
})
