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
  const [timerMinutes, setTimerMinutes] = useState<TimerMinutes>(initialTimerMinutes)
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(() =>
    toInitialRemainingSeconds(initialTimerMinutes),
  )
  const [sleepComputerOnEnd, setSleepComputerOnEnd] = useState(false)

  const timerMinutesRef = useRef<TimerMinutes>(timerMinutes)
  const remainingRef = useRef<number | null>(remainingSeconds)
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
      const nextRemaining = toInitialRemainingSeconds(minutes)
      timerMinutesRef.current = minutes
      remainingRef.current = nextRemaining
      setTimerMinutes(minutes)
      setRemainingSeconds(nextRemaining)
    },
    [cancelFadeIfScheduled],
  )

  const toggleSleepComputerOnEnd = useCallback(() => {
    setSleepComputerOnEnd((prev) => !prev)
  }, [])

  useEffect(() => {
    if (!isPlaying || timerMinutes === null) return

    const currentRemaining = remainingRef.current
    if (
      currentRemaining !== null &&
      currentRemaining > 0 &&
      currentRemaining <= SLEEP_FADE_WINDOW_SEC &&
      !fadeScheduledRef.current
    ) {
      fadeScheduledRef.current = true
      engine.scheduleSleepFadeOut(currentRemaining)
    }

    const intervalId = window.setInterval(() => {
      const current = remainingRef.current
      if (current === null || current <= 0) return

      const next = current - 1
      remainingRef.current = next

      if (next <= SLEEP_FADE_WINDOW_SEC && next > 0 && !fadeScheduledRef.current) {
        fadeScheduledRef.current = true
        engine.scheduleSleepFadeOut(next)
      }

      if (next <= 0) {
        window.clearInterval(intervalId)
        fadeScheduledRef.current = false
        const resetRemaining = toInitialRemainingSeconds(timerMinutesRef.current)
        remainingRef.current = resetRemaining
        setRemainingSeconds(resetRemaining)
        if (platformRef.current.isDesktop && sleepComputerOnEndRef.current) {
          sleepComputerOnEndRef.current = false
          setSleepComputerOnEnd(false)
          void platformRef.current.requestSystemSleep()
        }
        onCompleteRef.current()
        return
      }

      setRemainingSeconds(next)
    }, 1000)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [engine, isPlaying, timerMinutes])

  return {
    timerMinutes,
    remainingSeconds,
    sleepComputerOnEnd,
    selectTimer,
    toggleSleepComputerOnEnd,
    cancelFadeIfScheduled,
  }
}
