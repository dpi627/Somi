import { useCallback, useEffect, useRef, useState } from 'react'
import type { TrackId } from '../types/somi'
import type { RevealState } from './contract'
import { REVEAL_FADE_MS } from './timings'

/**
 * The paper tag beside a pressed animal: `held` while the finger stays down, `fading` for REVEAL_FADE_MS after it
 * lifts, then gone. Pressing again while it fades brings it straight back.
 */
export function useAnimalReveal() {
  const [reveal, setRevealState] = useState<RevealState | null>(null)
  const revealRef = useRef<RevealState | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const setReveal = (next: RevealState | null) => {
    revealRef.current = next
    setRevealState(next)
  }

  const clearTimer = () => {
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
  }

  const hold = useCallback((trackId: TrackId) => {
    clearTimer()
    setReveal({ trackId, phase: 'held' })
  }, [])

  const release = useCallback(() => {
    const current = revealRef.current
    if (!current || current.phase === 'fading') return
    clearTimer()
    setReveal({ trackId: current.trackId, phase: 'fading' })
    timer.current = setTimeout(() => {
      timer.current = null
      setReveal(null)
    }, REVEAL_FADE_MS)
  }, [])

  useEffect(() => clearTimer, [])

  return { reveal, hold, release }
}
