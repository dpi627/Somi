import gsap from 'gsap'
import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import type { TrackId } from '../types/somi'

const CROSSFADE_DURATION_SEC = 1.2
const REDUCED_CROSSFADE_DURATION_SEC = 0.4

/**
 * Crossfades stacked `[data-track-layer]` gradient layers inside `containerRef` via GSAP `power3.inOut`.
 */
export function useTrackCrossfade(
  containerRef: RefObject<HTMLElement | null>,
  trackId: TrackId,
  reducedMotion: boolean,
): void {
  const prevTrackIdRef = useRef<TrackId | null>(null)
  const reducedMotionRef = useRef(reducedMotion)
  reducedMotionRef.current = reducedMotion

  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return

    const layers = Array.from(container.querySelectorAll<HTMLElement>('[data-track-layer]'))
    if (layers.length === 0) return

    if (prevTrackIdRef.current === null) {
      prevTrackIdRef.current = trackId
      for (const layer of layers) {
        const isActive = layer.getAttribute('data-track-layer') === trackId
        gsap.set(layer, { opacity: isActive ? 1 : 0 })
      }
      return
    }

    if (prevTrackIdRef.current === trackId) return
    prevTrackIdRef.current = trackId

    const duration = reducedMotionRef.current
      ? REDUCED_CROSSFADE_DURATION_SEC
      : CROSSFADE_DURATION_SEC

    for (const layer of layers) {
      const isActive = layer.getAttribute('data-track-layer') === trackId
      gsap.to(layer, {
        opacity: isActive ? 1 : 0,
        duration,
        ease: 'power3.inOut',
        overwrite: true,
      })
    }
  }, [containerRef, trackId])

  useEffect(() => {
    const container = containerRef.current
    return () => {
      prevTrackIdRef.current = null
      if (!container) return
      const layers = container.querySelectorAll<HTMLElement>('[data-track-layer]')
      if (layers.length > 0) {
        gsap.killTweensOf(layers)
      }
    }
  }, [containerRef])
}
