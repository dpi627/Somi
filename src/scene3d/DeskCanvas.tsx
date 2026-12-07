import { useEffect, useRef, type MutableRefObject } from 'react'
import type { DeskWorld, DeskWorldFactory, HotspotRects, WorldState } from './contract'
import { loadDeskWorld } from './loadDeskWorld'

export type WorldAvailability = 'loading' | 'ready' | 'unavailable'

interface DeskCanvasProps {
  /** Injected in tests and previews; by default the three.js world is loaded on demand. */
  factory?: DeskWorldFactory
  state: WorldState
  worldRef: MutableRefObject<DeskWorld | null>
  onAvailability: (availability: WorldAvailability) => void
  onLayout: (rects: HotspotRects) => void
}

/**
 * The stage the desk world draws into. The world builds its own canvas inside this element (StrictMode mounts,
 * disposes and mounts again, and a disposed WebGL context must never be reused), receives every new WorldState, and
 * reports where its objects are so the DOM hotspots can be laid over them.
 */
export function DeskCanvas({ factory, state, worldRef, onAvailability, onLayout }: DeskCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const stateRef = useRef(state)
  stateRef.current = state
  const availabilityRef = useRef(onAvailability)
  availabilityRef.current = onAvailability
  const layoutRef = useRef(onLayout)
  layoutRef.current = onLayout

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    let disposed = false
    let world: DeskWorld | null = null
    let unsubscribe: (() => void) | null = null
    availabilityRef.current('loading')

    const build = (create: DeskWorldFactory) => {
      if (disposed) return
      try {
        world = create({ container, initialState: stateRef.current })
      } catch (error) {
        console.warn('Somi: the desk world could not start', error)
        availabilityRef.current('unavailable')
        return
      }
      worldRef.current = world
      unsubscribe = world.onLayout((rects) => layoutRef.current(rects))
      world.setState(stateRef.current)
      availabilityRef.current('ready')
    }

    if (factory) build(factory)
    else
      loadDeskWorld().then(build, (error: unknown) => {
        if (disposed) return
        console.warn('Somi: the desk world failed to load', error)
        availabilityRef.current('unavailable')
      })

    return () => {
      disposed = true
      unsubscribe?.()
      world?.dispose()
      if (worldRef.current === world) worldRef.current = null
    }
  }, [factory, worldRef])

  useEffect(() => {
    worldRef.current?.setState(state)
  }, [state, worldRef])

  return <div ref={containerRef} className="somi-stage" aria-hidden="true" />
}
