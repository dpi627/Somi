import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react'
import { tracksFor, trackLabel } from '../data/tracks'
import { TAP_SLOP_PX } from '../hooks/useSwipeGesture'
import { Portrait } from '../island/Portrait'
import type { RecordDragState } from '../scene3d/contract'
import type { TrackId, TrackMode } from '../types/somi'

interface RecordCrateProps {
  mode: TrackMode
  awake: boolean
  activeTrackId: TrackId
  /** The platter: dropping a record over it plays the record. */
  targetRef: RefObject<HTMLElement | null>
  onSelect: (id: TrackId) => void
  onDrop: (id: TrackId) => void
  onDragOverTarget: (over: boolean) => void
  /** The lifted record, for the desk world to carry under the pointer; null once it is put down. */
  onDragChange?: (drag: RecordDragState | null) => void
}

interface DragState {
  id: TrackId
  pointerId: number
  startX: number
  startY: number
  x: number
  y: number
  lifted: boolean
  over: boolean
}

export function isOverTarget(target: Element | null, x: number, y: number): boolean {
  if (!target) return false
  const rect = target.getBoundingClientRect()
  if (rect.width === 0 && rect.height === 0) return false
  // The platter is round, and seen from above at a slant it projects to an ellipse: test against that, a little
  // generous for a thumb
  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 2
  const rx = rect.width / 2 + 12
  const ry = rect.height / 2 + 12
  return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1
}

/** Select a portrait to change tracks or drag it to the play button to start. */
export function RecordCrate({
  mode,
  awake,
  activeTrackId,
  targetRef,
  onSelect,
  onDrop,
  onDragOverTarget,
  onDragChange,
}: RecordCrateProps) {
  const [drag, setDrag] = useState<DragState | null>(null)
  const dragRef = useRef<DragState | null>(null)
  const suppressClick = useRef(false)
  const callbacks = useRef({ onDragOverTarget, onDragChange })
  callbacks.current = { onDragOverTarget, onDragChange }

  useEffect(() => {
    const over = drag?.lifted === true && drag.over
    callbacks.current.onDragOverTarget(over)
  }, [drag?.lifted, drag?.over])

  useEffect(() => {
    callbacks.current.onDragChange?.(
      drag?.lifted ? { trackId: drag.id, clientX: drag.x, clientY: drag.y, overPlatter: drag.over } : null,
    )
  }, [drag?.lifted, drag?.id, drag?.x, drag?.y, drag?.over])

  const update = (next: DragState | null) => {
    dragRef.current = next
    setDrag(next)
  }

  const onPointerDown = (id: TrackId) => (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || event.isPrimary === false || dragRef.current) return
    suppressClick.current = false
    update({
      id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      lifted: false,
      over: false,
    })
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId)
    } catch {
      // Synthetic pointer events carry no active browser pointer
    }
  }

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const current = dragRef.current
    if (!current || current.pointerId !== event.pointerId) return
    const moved = Math.hypot(event.clientX - current.startX, event.clientY - current.startY)
    const lifted = current.lifted || moved > TAP_SLOP_PX
    update({
      ...current,
      x: event.clientX,
      y: event.clientY,
      lifted,
      over: lifted && isOverTarget(targetRef.current, event.clientX, event.clientY),
    })
  }

  const finish = (event: PointerEvent<HTMLButtonElement>, dropped: boolean) => {
    const current = dragRef.current
    if (!current || current.pointerId !== event.pointerId) return
    update(null)
    if (!current.lifted) return
    suppressClick.current = true
    if (dropped && isOverTarget(targetRef.current, event.clientX, event.clientY)) onDrop(current.id)
  }

  return (
    <div className="bt-crate">
      <div role="group" aria-label="唱片箱" className="bt-sleeves">
        {tracksFor(mode).map((track) => {
          const active = track.id === activeTrackId
          const lifted = drag?.lifted && drag.id === track.id
          return (
            <button
              key={track.id}
              type="button"
              className="somi-hotspot bt-sleeve"
              data-hotspot={`sleeve:${track.id}`}
              data-track-id={track.id}
              data-active={active ? 'true' : undefined}
              data-dragging={lifted ? 'true' : undefined}
              aria-label={trackLabel(track)}
              title={track.title + ' · ' + track.mood}
              aria-pressed={active}
              onPointerDown={onPointerDown(track.id)}
              onPointerMove={onPointerMove}
              onPointerUp={(event) => finish(event, true)}
              onPointerCancel={(event) => finish(event, false)}
              onClick={(event) => {
                if (suppressClick.current && event.detail > 0) {
                  suppressClick.current = false
                  return
                }
                onSelect(track.id)
              }}
            >
              <Portrait id={track.id} awake={awake} />
              <span>{track.title}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
