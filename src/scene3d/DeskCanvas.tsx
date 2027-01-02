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
  const areaRef = useRef<HTMLDivElement>(null)
  const stateRef = useRef(state)
  stateRef.current = state
  const availabilityRef = useRef(onAvailability)
  availabilityRef.current = onAvailability
  const layoutRef = useRef(onLayout)
  layoutRef.current = onLayout

  useEffect(() => {
    const container = containerRef.current
    const area = areaRef.current
    if (!container || !area) return
    let disposed = false
    let world: DeskWorld | null = null
    let unsubscribe: (() => void) | null = null
    availabilityRef.current('loading')

    const detach = () => {
      unsubscribe?.()
      unsubscribe = null
      if (worldRef.current === world) worldRef.current = null
    }

    const build = (create: DeskWorldFactory) => {
      if (disposed) return
      try {
        const instance: DeskWorld = create({
          container,
          area,
          initialState: stateRef.current,
          onContext(lost) {
            if (disposed || instance !== world) return
            if (lost) {
              // Leave this canvas in place for webglcontextrestored. The paper controls take over meanwhile.
              detach()
              layoutRef.current(new Map())
              availabilityRef.current('unavailable')
            } else if (worldRef.current === null) {
              world = null
              instance.dispose()
              build(create)
            }
          },
        })
        world = instance
        worldRef.current = instance
        unsubscribe = instance.onLayout((rects) => layoutRef.current(rects))
        instance.setState(stateRef.current)
        availabilityRef.current('ready')
      } catch (error) {
        detach()
        world?.dispose()
        world = null
        console.warn('Somi: the desk world could not start', error)
        availabilityRef.current('unavailable')
      }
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
      detach()
      world?.dispose()
    }
  }, [factory, worldRef])

  useEffect(() => {
    worldRef.current?.setState(state)
  }, [state, worldRef])

  return (
    <div ref={containerRef} className="somi-stage" aria-hidden="true">
      <div ref={areaRef} className="somi-spread" />
    </div>
  )
}
