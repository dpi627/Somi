import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useSwipeGesture } from '../hooks/useSwipeGesture'
import type { AppStatus, TrackId } from '../types/somi'
import { SkyLantern } from './pieces'
import { BOOK_H, GUTTER_Y, SCENES, type SceneLayer } from './scenes'

/** How long the old spread takes to fold flat before the next one rises (matches `--paper-down` in world.css). */
export const PAGE_FOLD_MS = 560

interface PopupBookProps {
  trackId: TrackId
  status: AppStatus
  /** False while the cover is still closed: every card lies flat on the page. */
  opened: boolean
  reducedMotion: boolean
  onSwipePrev: () => void
  onSwipeNext: () => void
}

const PAGE_OUTLINE = 'M10 8Q180 3 350 8L352 246L8 246Z'
const FLOOR_OUTLINE = `M8 ${GUTTER_Y}L352 ${GUTTER_Y}L360 314L0 314Z`

function layerFilter(layer: SceneLayer): string | undefined {
  if (layer.card === 'none') return undefined
  return layer.card === 'far' ? 'url(#pc-card-far)' : 'url(#pc-card)'
}

/**
 * The open pop-up book: a standing back page printed with the night sky, a lower page with the scene's ground, and
 * the scene's cards standing between them on hinges. Changing record folds the spread flat and raises the next one,
 * far cards first. The sleeper's eyes, breath and sleeping marks follow the player state through `data-status`.
 */
export function PopupBook({ trackId, status, opened, reducedMotion, onSwipePrev, onSwipeNext }: PopupBookProps) {
  const [shownId, setShownId] = useState(trackId)
  const [folding, setFolding] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (trackId === shownId) return
    if (reducedMotion) {
      setShownId(trackId)
      return
    }
    setFolding(true)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      timer.current = null
      setShownId(trackId)
      setFolding(false)
    }, PAGE_FOLD_MS)
  }, [trackId, shownId, reducedMotion])

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const gesture = useSwipeGesture<HTMLDivElement>({ onSwipePrev, onSwipeNext })
  const scene = SCENES[shownId]
  const phase = !opened ? 'closed' : folding ? 'folding' : 'standing'

  return (
    <div
      className="pc-book"
      data-status={status}
      data-phase={phase}
      data-scene={shownId}
      onPointerDown={gesture.onPointerDown}
      onPointerMove={gesture.onPointerMove}
      onPointerUp={gesture.onPointerUp}
      onPointerCancel={gesture.onPointerCancel}
      onLostPointerCapture={gesture.onLostPointerCapture}
      onTouchStart={gesture.onTouchStart}
      onTouchMove={gesture.onTouchMove}
      onTouchEnd={gesture.onTouchEnd}
      onTouchCancel={gesture.onTouchCancel}
    >
      <div className="pc-book-art" aria-hidden="true">
        <svg className="pc-book-sheet" viewBox={`0 0 360 ${BOOK_H}`}>
          <path d={PAGE_OUTLINE} fill={scene.skyTone} />
          {/* 鐵窗花: an iron-grille border printed round the page */}
          <path
            d={`${PAGE_OUTLINE}M22 22L22 236L338 236L338 22Z`}
            fill="url(#pc-grille)"
            fillRule="evenodd"
            opacity="0.5"
          />
          <path d="M22 22L338 22L338 236L22 236Z" fill="none" stroke="#efdcae" strokeOpacity="0.32" strokeWidth="1" />
          <g key={shownId} className="pc-sky">
            {scene.sky}
          </g>
          {status === 'completed' && (
            <g className="pc-lantern-rise pc-lantern-goodnight">
              <SkyLantern x={180} y={150} />
            </g>
          )}
          <path d={FLOOR_OUTLINE} fill={scene.ground} />
          <path d={`M8 ${GUTTER_Y}L352 ${GUTTER_Y}`} stroke="#121735" strokeOpacity="0.55" strokeWidth="2.4" />
          {scene.groundMarks}
          {/* the page block seen at the front edge */}
          <path d="M0 314L360 314L358 317L2 317Z" fill="#e6d0a0" />
          <path d="M2 317L358 317L356 319.5L4 319.5Z" fill="#cdb687" />
        </svg>

        <div key={shownId} className="pc-stage">
          {scene.layers.map((layer, index) => {
            const style = {
              '--i': index,
              '--hinge': `${((layer.hinge / BOOK_H) * 100).toFixed(2)}%`,
            } as CSSProperties
            const filter = layerFilter(layer)
            const print = <g filter={filter}>{layer.content}</g>
            return (
              <div
                key={layer.key}
                className="pc-layer"
                data-layer={layer.key}
                data-sway={layer.sway ? 'true' : undefined}
                style={style}
              >
                <svg viewBox={`0 0 360 ${BOOK_H}`}>
                  {layer.blur ? <g filter={`url(#pc-blur-${layer.blur})`}>{print}</g> : print}
                  {layer.life && <g className="pc-life">{layer.life}</g>}
                </svg>
              </div>
            )
          })}
        </div>

        {scene.overlay && (
          <svg key={`${shownId}-overlay`} className="pc-book-overlay" viewBox={`0 0 360 ${BOOK_H}`}>
            {scene.overlay}
          </svg>
        )}
        <div className="pc-fibre" />
      </div>
    </div>
  )
}
