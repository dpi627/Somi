import { useEffect, useMemo, useRef, useState } from 'react'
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
  const [sceneId, setSceneId] = useState(trackId)
  const [folding, setFolding] = useState(false)
  const [turn, setTurn] = useState<TurnDirection>(1)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (trackId === sceneId) return
    setTurn(turnDirection(sceneId, trackId))
    if (reducedMotion || !opened) {
      setSceneId(trackId)
      return
    }
    setFolding(true)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      timer.current = null
      setSceneId(trackId)
      setFolding(false)
    }, PAGE_FOLD_MS)
  }, [trackId, sceneId, reducedMotion, opened])

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const phase: BookPhase = !opened ? 'closed' : folding ? 'folding' : 'standing'
  return useMemo(() => ({ sceneId, phase, turn }), [sceneId, phase, turn])
}
