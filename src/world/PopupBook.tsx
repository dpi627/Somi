import type { PointerEvent } from 'react'
import { useSwipeGesture } from '../hooks/useSwipeGesture'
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
  onHoldAnimal: (trackId: TrackId) => void
  onReleaseAnimal: () => void
}

/**
 * The transparent surface laid over the open pop-up book, drawn by the desk world. Swiping it turns the page;
 * pressing the sleeping animal stands a paper tag up beside it, which fades once the finger lifts. `data-status`,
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
  onHoldAnimal,
  onReleaseAnimal,
}: PopupBookProps) {
  const gesture = useSwipeGesture<HTMLDivElement>({
    onSwipePrev,
    onSwipeNext,
    // A sideways swipe that started on the animal turns the page: the tag lets go as soon as the swipe begins
    onDrag: (dx) => {
      if (dx !== null) onReleaseAnimal()
    },
  })

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    gesture.onPointerDown(event)
    if (event.isPrimary === false || (event.button !== undefined && event.button !== 0)) return
    const hit = pickAt(event.clientX, event.clientY)
    if (hit?.kind === 'animal') onHoldAnimal(hit.trackId)
  }

  const letGo = (handler: (event: PointerEvent<HTMLDivElement>) => void) => (event: PointerEvent<HTMLDivElement>) => {
    handler(event)
    onReleaseAnimal()
  }

  return (
    <div
      className="somi-hotspot pc-book"
      data-hotspot="book"
      data-status={status}
      data-phase={phase}
      data-scene={sceneId}
      data-animal={ANIMAL_KEY[sceneId]}
      data-reveal={reveal ? reveal.phase : undefined}
      aria-hidden="true"
      onPointerDown={onPointerDown}
      onPointerMove={gesture.onPointerMove}
      onPointerUp={letGo(gesture.onPointerUp)}
      onPointerCancel={letGo(gesture.onPointerCancel)}
      onLostPointerCapture={letGo(gesture.onLostPointerCapture)}
      onTouchStart={gesture.onTouchStart}
      onTouchMove={gesture.onTouchMove}
      onTouchEnd={gesture.onTouchEnd}
      onTouchCancel={gesture.onTouchCancel}
    />
  )
}
