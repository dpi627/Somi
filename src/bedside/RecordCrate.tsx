import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { TRACKS, trackLabel } from '../data/tracks'
import { TAP_SLOP_PX } from '../hooks/useSwipeGesture'
import type { TrackId } from '../types/somi'
import { AnimalBadge } from './AnimalBadge'

interface RecordCrateProps {
  activeTrackId: TrackId
  /** The platter: dropping a record over it plays the record. */
  targetRef: RefObject<HTMLElement | null>
  onSelect: (id: TrackId) => void
  onDrop: (id: TrackId) => void
  onDragOverTarget: (over: boolean) => void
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
  // The platter is round: test against its circle, a little generous for a thumb
  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 2
  const r = Math.max(rect.width, rect.height) / 2 + 12
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r
}

/**
 * A kraft-paper crate of five record sleeves at the foot of the desk. Tap a sleeve to choose its record (it swaps
 * onto the platter, crossfading if music is playing); drag a sleeve's record onto the platter to choose and play it.
 */
export function RecordCrate({ activeTrackId, targetRef, onSelect, onDrop, onDragOverTarget }: RecordCrateProps) {
  const [drag, setDrag] = useState<DragState | null>(null)
  const dragRef = useRef<DragState | null>(null)
  const suppressClick = useRef(false)
  const callbacks = useRef({ onDragOverTarget })
  callbacks.current = { onDragOverTarget }

  useEffect(() => {
    const over = drag?.lifted === true && drag.over
    callbacks.current.onDragOverTarget(over)
  }, [drag?.lifted, drag?.over])

  const update = (next: DragState | null) => {
    dragRef.current = next
    setDrag(next)
  }

  const onPointerDown = (id: TrackId) => (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || event.isPrimary === false || dragRef.current) return
    suppressClick.current = false
    update({ id, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY, lifted: false, over: false })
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
      <div className="bt-crate-box" aria-hidden="true" />
      <div role="group" aria-label="唱片箱" className="bt-sleeves">
        {TRACKS.map((track, index) => {
          const active = track.id === activeTrackId
          const lifted = drag?.lifted && drag.id === track.id
          return (
            <button
              key={track.id}
              type="button"
              className="bt-sleeve"
              data-track-id={track.id}
              data-active={active ? 'true' : undefined}
              data-dragging={lifted ? 'true' : undefined}
              aria-label={trackLabel(track)}
              aria-pressed={active}
              style={{ '--tilt': `${(index - 2) * 2.2}deg`, '--sleeve': track.palette.sky, '--sleeve-band': track.palette.lead } as CSSProperties}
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
              <svg viewBox="0 0 60 64" aria-hidden="true">
                {/* the record peeking out of its sleeve; gone while it is on the platter */}
                {!active && !lifted && (
                  <g>
                    <circle cx="30" cy="20" r="22" fill="#2a2128" className="pc-cut" />
                    <circle cx="30" cy="20" r="8" fill="url(#pc-hakka-small)" />
                  </g>
                )}
                <rect x="3" y="18" width="54" height="44" rx="3" fill="var(--sleeve)" className="pc-cut" filter="url(#pc-card)" />
                <rect x="3" y="52" width="54" height="10" fill="var(--sleeve-band)" />
                <path d="M3 18L57 18" stroke="#efdcae" strokeOpacity="0.35" strokeWidth="1.2" />
                <g transform="translate(30 37) scale(0.62)">
                  <AnimalBadge trackId={track.id} />
                </g>
              </svg>
            </button>
          )
        })}
      </div>
      {drag?.lifted &&
        createPortal(
          <div className="bt-drag-record" data-over={drag.over ? 'true' : undefined} style={{ transform: `translate(${drag.x}px, ${drag.y}px)` }} aria-hidden="true">
            <svg viewBox="-50 -50 100 100">
              <circle r="46" fill="#2a2128" filter="url(#pc-lift)" />
              <circle r="30" fill="none" stroke="#3c323a" strokeWidth="1.2" />
              <circle r="38" fill="none" stroke="#3c323a" strokeWidth="1.2" />
              <circle r="17" fill="url(#pc-hakka)" />
              <circle r="11" fill="#efdcae" />
              <g transform="scale(0.48)">
                <AnimalBadge trackId={drag.id} />
              </g>
            </svg>
          </div>,
          document.body,
        )}
    </div>
  )
}
