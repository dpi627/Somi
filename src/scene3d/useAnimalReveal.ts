import { useCallback, useEffect, useRef, useState } from 'react'
import type { TrackId } from '../types/somi'
import type { RevealState } from './contract'
import { REVEAL_FADE_MS } from './timings'

/**
 * What becomes of the paper tag when the spread turns to another record (`nextSceneId`) while the tag is up or
 * fading. Return the tag the new spread should show, or null for none.
 */
export function revealAfterTurn(reveal: RevealState | null, nextSceneId: TrackId): RevealState | null {
  // TODO(you): choose what a page turn does to a tag that is up. Placeholder: the turn takes the tag away.
  void nextSceneId
  void reveal
  return null
}

/**
 * The paper tag beside a tapped animal: a tap stands it up (`shown`) and it stays; tapping the animal again lets it
 * fade for REVEAL_FADE_MS, then it is gone. Tapping while it fades brings it straight back. `sceneId` is the spread
 * on the page: when it changes, `revealAfterTurn` decides what is left of the tag.
 */
export function useAnimalReveal(sceneId: TrackId) {
  const [reveal, setRevealState] = useState<RevealState | null>(null)
  const revealRef = useRef<RevealState | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearTimer = () => {
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
  }

  const setReveal = useCallback((next: RevealState | null) => {
    clearTimer()
    revealRef.current = next
    setRevealState(next)
    if (next?.phase === 'fading') {
      timer.current = setTimeout(() => {
        timer.current = null
        revealRef.current = null
        setRevealState(null)
      }, REVEAL_FADE_MS)
    }
  }, [])

  /** A tap on the sleeper: stands its tag up, or, if that tag is already up, lets it fade. */
  const toggle = useCallback(
    (trackId: TrackId) => {
      const current = revealRef.current
      if (current?.phase === 'shown' && current.trackId === trackId) setReveal({ trackId, phase: 'fading' })
      else setReveal({ trackId, phase: 'shown' })
    },
    [setReveal],
  )

  /** Takes the tag away at once (the book is closing). */
  const clear = useCallback(() => setReveal(null), [setReveal])

  const lastSceneRef = useRef(sceneId)
  useEffect(() => {
    if (lastSceneRef.current === sceneId) return
    lastSceneRef.current = sceneId
    if (revealRef.current) setReveal(revealAfterTurn(revealRef.current, sceneId))
  }, [sceneId, setReveal])

  useEffect(() => clearTimer, [])

  return { reveal, toggle, clear }
}
