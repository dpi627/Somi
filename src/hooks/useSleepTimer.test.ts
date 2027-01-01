import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { FakePlatformAdapter } from '../test/fakes/fakePlatformAdapter'
import { FakeSoundEngine } from '../test/fakes/fakeSoundEngine'
import { useSleepTimer } from './useSleepTimer'

function startTimer() {
  const engine = new FakeSoundEngine()
  const platform = new FakePlatformAdapter(true)
  const onComplete = vi.fn()
  const hook = renderHook(
    (isPlaying) => useSleepTimer({ engine, platform, isPlaying, onComplete, initialTimerMinutes: 15 }),
    { initialProps: true },
  )
  return { ...hook, engine, platform, onComplete }
}

describe('sleep timer when callbacks are delayed', () => {
  it('schedules only the remaining fade after a missed minute boundary', () => {
    const { result, engine, onComplete } = startTimer()
    act(() => {
      vi.setSystemTime(Date.now() + 867_500)
      vi.advanceTimersByTime(1_000)
    })
    expect(result.current.remainingSeconds).toBe(32)
    expect(engine.sleepFadeCalls).toEqual([31.5])
    act(() => { vi.advanceTimersByTime(31_500) })
    expect(onComplete).toHaveBeenCalledTimes(1)
    expect(engine.sleepFadeCalls).toEqual([31.5])
  })

  it('finishes only once when returning to a page after the deadline', () => {
    const { result, engine, platform, onComplete } = startTimer()
    act(() => result.current.toggleSleepComputerOnEnd())
    act(() => {
      vi.setSystemTime(Date.now() + 950_000)
      document.dispatchEvent(new Event('visibilitychange'))
      document.dispatchEvent(new Event('visibilitychange'))
      vi.advanceTimersByTime(5_000)
    })
    expect(onComplete).toHaveBeenCalledTimes(1)
    expect(platform.systemSleepCalls).toBe(1)
    expect(result.current.sleepComputerOnEnd).toBe(false)
    expect(result.current.remainingSeconds).toBe(900)
    expect(engine.sleepFadeCalls).toEqual([])
  })

  it('counts the time before a pause and preserves partial seconds across resume', () => {
    const { result, rerender, engine } = startTimer()
    vi.setSystemTime(Date.now() + 839_500)
    rerender(false)
    expect(result.current.remainingSeconds).toBe(61)
    vi.setSystemTime(Date.now() + 50_000)
    rerender(true)
    act(() => { vi.advanceTimersByTime(500) })
    expect(result.current.remainingSeconds).toBe(60)
    expect(engine.sleepFadeCalls).toEqual([60])
  })

  it('starts a full new duration when selecting the same preset between ticks', () => {
    const { result, engine } = startTimer()
    act(() => { vi.advanceTimersByTime(840_500) })
    act(() => result.current.selectTimer(15))
    expect(engine.cancelSleepFadeCount).toBe(1)
    act(() => { vi.advanceTimersByTime(999) })
    expect(result.current.remainingSeconds).toBe(900)
    act(() => { vi.advanceTimersByTime(1) })
    expect(result.current.remainingSeconds).toBe(899)
  })
})
