import { useEffect, useMemo, useState } from 'react'
import { TRACKS, trackIndex } from '../data/tracks'
import type { TrackId } from '../types/somi'
import type { BookPhase, TurnDirection } from './contract'
import { PAGE_FOLD_MS } from './timings'

/** Forward (+1) when `next` lies at most half the shelf after `prev`, so the page always turns the short way round. */
export function turnDirection(prev: TrackId, next: TrackId): TurnDirection {
  const n = TRACKS.length
  const step = (trackIndex(next) - trackIndex(prev) + n) % n
  return step !== 0 && step <= n / 2 ? 1 : -1
}

/**
 * The pop-up book's spread: changing record turns a page, and half-way through the turn the spread underneath becomes
 * the new scene. Under reduced motion the scene changes at once.
 */
export function useSpreadTurn({ trackId, opened, reducedMotion }: { trackId: TrackId; opened: boolean; reducedMotion: boolean }) {
  const [spread, setSpread] = useState<{ sceneId: TrackId; turn: TurnDirection }>({ sceneId: trackId, turn: 1 })
  const changed = trackId !== spread.sceneId
  const turn = changed ? turnDirection(spread.sceneId, trackId) : spread.turn
  const folding = changed && opened && !reducedMotion

  useEffect(() => {
    if (!changed) return
    const settle = () => setSpread({ sceneId: trackId, turn })
    if (!folding) {
      settle()
      return
    }
    // A new selection, closing the book or enabling reduced motion cancels this turn.
    const timer = setTimeout(settle, PAGE_FOLD_MS)
    return () => clearTimeout(timer)
  }, [changed, folding, trackId, turn])

  const sceneId = folding ? spread.sceneId : trackId
  const phase: BookPhase = !opened ? 'closed' : folding ? 'folding' : 'standing'
  return useMemo(() => ({ sceneId, phase, turn }), [sceneId, phase, turn])
}
