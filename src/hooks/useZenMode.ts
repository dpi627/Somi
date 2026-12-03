import { useCallback, useEffect, useRef, useState } from 'react'
import type { ActivePanel } from '../types/somi'
import { isTextEditableTarget } from './keyboardTarget'

export const ZEN_IDLE_TIMEOUT_MS = 15_000

const ACTIVITY_EVENTS: ReadonlyArray<keyof WindowEventMap> = [
  'pointermove',
  'mousemove',
  'pointerdown',
  'mousedown',
  'touchstart',
  'click',
  'keydown',
  'wheel',
]

function isZenShortcutEvent(event: Event): boolean {
  if (!(event instanceof KeyboardEvent)) return false
  if (event.ctrlKey || event.metaKey || event.altKey) return false
  if (isTextEditableTarget(event.target)) return false
  return event.key.toLowerCase() === 'z'
}

export interface UseZenModeOptions {
  isPlaying: boolean
  activePanel: ActivePanel
  timeoutMs?: number
}

export interface UseZenModeResult {
  isZen: boolean
  toggleZen: () => void
  wakeFromZen: () => void
}

/**
 * Manages the 15-second inactivity Zen Mode timer during active playback when no panel is open.
 */
export function useZenMode({
  isPlaying,
  activePanel,
  timeoutMs = ZEN_IDLE_TIMEOUT_MS,
}: UseZenModeOptions): UseZenModeResult {
  const [isZen, setIsZen] = useState(false)
  const timerRef = useRef<number | null>(null)
  const canAutoZen = isPlaying && activePanel === 'none'

  const clearIdleTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const scheduleIdleTimer = useCallback(() => {
    clearIdleTimer()
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null
      setIsZen(true)
    }, timeoutMs)
  }, [clearIdleTimer, timeoutMs])

  const wakeFromZen = useCallback(() => {
    setIsZen(false)
    if (canAutoZen) {
      scheduleIdleTimer()
    }
  }, [canAutoZen, scheduleIdleTimer])

  const toggleZen = useCallback(() => {
    if (!canAutoZen) return
    setIsZen((prev) => !prev)
  }, [canAutoZen])

  useEffect(() => {
    if (!canAutoZen) {
      clearIdleTimer()
      setIsZen(false)
      return
    }

    if (!isZen) {
      scheduleIdleTimer()
    } else {
      clearIdleTimer()
    }

    const handleActivity = (event: Event) => {
      if (isZenShortcutEvent(event)) return
      setIsZen((prev) => (prev ? false : prev))
      scheduleIdleTimer()
    }

    for (const eventName of ACTIVITY_EVENTS) {
      window.addEventListener(eventName, handleActivity, { passive: true })
    }

    return () => {
      clearIdleTimer()
      for (const eventName of ACTIVITY_EVENTS) {
        window.removeEventListener(eventName, handleActivity)
      }
    }
  }, [canAutoZen, clearIdleTimer, isZen, scheduleIdleTimer])

  return {
    isZen: canAutoZen && isZen,
    toggleZen,
    wakeFromZen,
  }
}
