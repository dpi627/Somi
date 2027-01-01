import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PAGE_FOLD_MS } from './timings'
import { useSpreadTurn } from './useSpreadTurn'

const initial: Parameters<typeof useSpreadTurn>[0] = { trackId: 'cloud-forest', opened: true, reducedMotion: false }
const next = { ...initial, trackId: 'firefly-creek' } as const
const advance = (ms: number) => act(() => { vi.advanceTimersByTime(ms) })

describe('interrupted page turns', () => {
  it('drops a pending turn when the original record is selected again', () => {
    const { result, rerender } = renderHook(useSpreadTurn, { initialProps: initial })
    rerender(next)
    expect(result.current).toMatchObject({ phase: 'folding', sceneId: initial.trackId })
    advance(PAGE_FOLD_MS / 2)
    rerender(initial)
    expect(result.current).toMatchObject({ phase: 'standing', sceneId: initial.trackId })
    advance(PAGE_FOLD_MS)
    expect(result.current).toMatchObject({ phase: 'standing', sceneId: initial.trackId })
  })

  it.each([
    { opened: true, reducedMotion: true, phase: 'standing' },
    { opened: false, reducedMotion: false, phase: 'closed' },
  ])('settles immediately on entering $phase and discards the stale timer', ({ opened, reducedMotion, phase }) => {
    const { result, rerender } = renderHook(useSpreadTurn, { initialProps: initial })
    rerender(next)
    advance(PAGE_FOLD_MS / 2)
    rerender({ ...next, opened, reducedMotion })
    expect(result.current).toMatchObject({ phase, sceneId: next.trackId })
    rerender({ ...initial, opened, reducedMotion })
    rerender(initial)
    advance(PAGE_FOLD_MS)
    expect(result.current).toMatchObject({ phase: 'standing', sceneId: initial.trackId })
  })

  it('starts a fresh half-turn for the latest record', () => {
    const { result, rerender } = renderHook(useSpreadTurn, { initialProps: initial })
    rerender(next)
    advance(PAGE_FOLD_MS / 2)
    rerender({ ...initial, trackId: 'starry-paddies' })
    advance(PAGE_FOLD_MS / 2)
    expect(result.current).toEqual({ phase: 'folding', sceneId: initial.trackId, turn: -1 })
    advance(PAGE_FOLD_MS / 2)
    expect(result.current).toEqual({ phase: 'standing', sceneId: 'starry-paddies', turn: -1 })
  })
})
