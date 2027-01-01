import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react'
import type { HotspotRects, ScreenRect } from './contract'

/** Every hotspot is at least this large, centred on its object, so a thumb can always find it. */
export const MIN_HOTSPOT_PX = 44

export function padRect(rect: ScreenRect, min = MIN_HOTSPOT_PX): ScreenRect {
  const width = Math.max(min, rect.width)
  const height = Math.max(min, rect.height)
  return {
    left: rect.left - (width - rect.width) / 2,
    top: rect.top - (height - rect.height) / 2,
    width,
    height,
    depth: rect.depth,
  }
}

/** Stacking order from camera distance: the nearest object's hotspot takes the tap where two overlap. */
export function stackOrder(depth: number | undefined): string {
  return depth === undefined ? '' : String(Math.max(1, Math.round(1000 - depth * 4)))
}

const px = (v: number) => `${Math.round(v * 10) / 10}px`

/**
 * Lays each `[data-hotspot]` element under `rootRef` over its 3D object, from the rectangles the world reports. The
 * last rectangles are re-applied after every commit, so hotspots that mount later (or re-render) land in place too.
 * Writes go straight to the elements' styles: no React render per frame.
 */
export function useHotspotPlacement(rootRef: RefObject<HTMLElement | null>) {
  const rectsRef = useRef<HotspotRects | null>(null)

  const place = useCallback(() => {
    const root = rootRef.current
    const rects = rectsRef.current
    if (!root || !rects) return
    for (const el of root.querySelectorAll<HTMLElement>('[data-hotspot]')) {
      const id = el.dataset.hotspot as Parameters<HotspotRects['get']>[0]
      const rect = rects.get(id)
      if (!rect) {
        if (!el.hasAttribute('data-placed')) continue
        el.removeAttribute('data-placed')
        // A fallback paper button must take its size and position from the flow again.
        for (const prop of ['left', 'top', 'width', 'height', 'z-index']) el.style.removeProperty(prop)
        continue
      }
      const padded = padRect(rect)
      const s = el.style
      const left = px(padded.left)
      const top = px(padded.top)
      const width = px(padded.width)
      const height = px(padded.height)
      if (s.left !== left) s.left = left
      if (s.top !== top) s.top = top
      if (s.width !== width) s.width = width
      if (s.height !== height) s.height = height
      const z = stackOrder(padded.depth)
      if (s.zIndex !== z) s.zIndex = z
      el.setAttribute('data-placed', 'true')
    }
  }, [rootRef])

  useLayoutEffect(() => {
    place()
  })

  const apply = useCallback(
    (rects: HotspotRects) => {
      rectsRef.current = rects
      place()
    },
    [place],
  )

  return apply
}
