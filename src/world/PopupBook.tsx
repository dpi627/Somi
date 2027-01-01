import { useRef, type PointerEvent } from 'react'
import { SWIPE_HINT } from '../data/copy'
import { TAP_SLOP_PX, useSwipeGesture } from '../hooks/useSwipeGesture'
import type { BookPhase, PickHit, RevealState } from '../scene3d/contract'
import { ANIMAL_KEY } from '../scene3d/scenes/layouts'
import { PAGE_FOLD_MS } from '../scene3d/timings'
import type { AppStatus, TrackId } from '../types/somi'

export { PAGE_FOLD_MS }

interface PopupBookProps {
  status: AppStatus
  /** The scene the spread shows and where it is in its page turn (from useSpreadTurn). */
  sceneId: TrackId
  phase: BookPhase
  reveal: RevealState | null
  /** What lies under a viewport point in the 3D book. */
  pickAt: (clientX: number, clientY: number) => PickHit | null
  onSwipePrev: () => void
  onSwipeNext: () => void
  /** A tap (not a swipe) that landed on the sleeper: its paper tag comes up, or goes if it was up. */
  onTapAnimal: (trackId: TrackId) => void
}

/**
 * The transparent surface laid over the open pop-up book, drawn by the desk world. Swiping it turns the page;
 * tapping the sleeping animal stands a paper tag up beside it, and tapping it again lets the tag fade. `data-status`,
 * `data-phase` and `data-scene` mirror what the world shows.
 */
export function PopupBook({
  status,
  sceneId,
  phase,
  reveal,
  pickAt,
  onSwipePrev,
  onSwipeNext,
  onTapAnimal,
}: PopupBookProps) {
  /** The sleeper under the finger when it came down, until the press turns out to be a swipe or a drift. */
  const tapRef = useRef<{ trackId: TrackId; x: number; y: number } | null>(null)
  const gesture = useSwipeGesture<HTMLDivElement>({
    onSwipePrev,
    onSwipeNext,
    // A sideways swipe that started on the animal turns the page instead of naming it
    onDrag: (dx) => {
      if (dx !== null) tapRef.current = null
    },
  })

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    gesture.onPointerDown(event)
    tapRef.current = null
    if (event.isPrimary === false || (event.button !== undefined && event.button !== 0)) return
    const hit = pickAt(event.clientX, event.clientY)
    if (hit?.kind === 'animal') tapRef.current = { trackId: hit.trackId, x: event.clientX, y: event.clientY }
  }

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    gesture.onPointerUp(event)
    const tap = tapRef.current
    tapRef.current = null
    if (tap && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) <= TAP_SLOP_PX) onTapAnimal(tap.trackId)
  }

  const forget = (handler: (event: PointerEvent<HTMLDivElement>) => void) => (event: PointerEvent<HTMLDivElement>) => {
    handler(event)
    tapRef.current = null
  }

  return (
    <div
      className="somi-hotspot pc-book"
      data-hotspot="book"
      data-swipe-hint={SWIPE_HINT}
      data-status={status}
      data-phase={phase}
      data-scene={sceneId}
      data-animal={ANIMAL_KEY[sceneId]}
      data-reveal={reveal ? reveal.phase : undefined}
      aria-hidden="true"
      onPointerDown={onPointerDown}
      onPointerMove={gesture.onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={forget(gesture.onPointerCancel)}
      onLostPointerCapture={forget(gesture.onLostPointerCapture)}
      onTouchStart={gesture.onTouchStart}
      onTouchMove={gesture.onTouchMove}
      onTouchEnd={gesture.onTouchEnd}
      onTouchCancel={gesture.onTouchCancel}
    />
  )
}
