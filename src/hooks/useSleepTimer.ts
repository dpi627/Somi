import { useCallback, useEffect, useRef, useState } from 'react'
import type { SoundEngine } from '../audio/soundEngine'
import type { PlatformAdapter } from '../platform/platformAdapter'
import { DEFAULT_PREFERENCES, type TimerMinutes } from '../types/somi'

export const SLEEP_FADE_WINDOW_SEC = 60

export function toInitialRemainingSeconds(minutes: TimerMinutes): number | null {
  return minutes === null ? null : minutes * 60
}

export interface UseSleepTimerOptions {
  engine: SoundEngine
  platform: PlatformAdapter
  isPlaying: boolean
  onComplete: () => void
  initialTimerMinutes?: TimerMinutes
}

export function useSleepTimer({
  engine,
  platform,
  isPlaying,
  onComplete,
  initialTimerMinutes = DEFAULT_PREFERENCES.timerMinutes,
}: UseSleepTimerOptions) {
  // A fresh selection restarts the countdown even if the user taps the same preset.
  const [selection, setSelection] = useState({ minutes: initialTimerMinutes })
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(() =>
    toInitialRemainingSeconds(initialTimerMinutes),
  )
  const [sleepComputerOnEnd, setSleepComputerOnEnd] = useState(false)

  const pausedRef = useRef<{ selection: typeof selection; remainingMs: number } | null>(null)
  const fadeScheduledRef = useRef(false)
  const sleepComputerOnEndRef = useRef(sleepComputerOnEnd)
  sleepComputerOnEndRef.current = sleepComputerOnEnd
  const platformRef = useRef(platform)
  platformRef.current = platform
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  const cancelFadeIfScheduled = useCallback(() => {
    if (fadeScheduledRef.current) {
      fadeScheduledRef.current = false
      engine.cancelSleepFadeOut()
    }
  }, [engine])

  const selectTimer = useCallback(
    (minutes: TimerMinutes) => {
      cancelFadeIfScheduled()
      setSelection({ minutes })
      setRemainingSeconds(toInitialRemainingSeconds(minutes))
    },
    [cancelFadeIfScheduled],
  )

  const toggleSleepComputerOnEnd = useCallback(() => {
    setSleepComputerOnEnd((prev) => !prev)
  }, [])

  useEffect(() => {
    const duration = toInitialRemainingSeconds(selection.minutes)
    if (duration === null) return

    const paused = pausedRef.current
    let remainingMs = paused?.selection === selection ? paused.remainingMs : duration * 1000
    if (!isPlaying) {
      setRemainingSeconds(Math.ceil(remainingMs / 1000))
      return
    }

    // Hidden tabs may skip many ticks. Measure elapsed wall time and keep subsecond
    // precision through pauses, even when the displayed seconds round up.
    let lastTick = Date.now()
    let timeout: number
    function updateClock() {
      const now = Date.now()
      remainingMs = Math.max(0, remainingMs - Math.max(0, now - lastTick))
      lastTick = now
    }

    function stop() {
      window.clearTimeout(timeout)
      document.removeEventListener('visibilitychange', tick)
    }

    function tick() {
      window.clearTimeout(timeout)
      updateClock()
      if (remainingMs === 0) {
        stop()
        pausedRef.current = null
        fadeScheduledRef.current = false
        setRemainingSeconds(duration)
        if (platformRef.current.isDesktop && sleepComputerOnEndRef.current) {
          sleepComputerOnEndRef.current = false
          setSleepComputerOnEnd(false)
          void platformRef.current.requestSystemSleep()
        }
        onCompleteRef.current()
        return
      }

      const seconds = remainingMs / 1000
      setRemainingSeconds(Math.ceil(seconds))
      if (seconds <= SLEEP_FADE_WINDOW_SEC && !fadeScheduledRef.current) {
        fadeScheduledRef.current = true
        engine.scheduleSleepFadeOut(seconds)
      }
      timeout = window.setTimeout(tick, remainingMs % 1000 || 1000)
    }

    document.addEventListener('visibilitychange', tick)
    tick()
    return () => {
      stop()
      updateClock()
      pausedRef.current = remainingMs > 0 ? { selection, remainingMs } : null
    }
  }, [engine, isPlaying, selection])

  return {
    timerMinutes: selection.minutes,
    remainingSeconds,
    sleepComputerOnEnd,
    selectTimer,
    toggleSleepComputerOnEnd,
    cancelFadeIfScheduled,
  }
}
