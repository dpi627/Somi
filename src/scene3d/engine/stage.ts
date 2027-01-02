import * as THREE from 'three'

type Frame = (dt: number) => void

export interface Stage {
  readonly renderer: THREE.WebGLRenderer
  readonly canvas: HTMLCanvasElement
  /** Drawing size in CSS pixels. */
  readonly size: { width: number; height: number }
  /** Pause with null. A lost stage stays stopped until its owner replaces it. */
  setFrame(frame: Frame | null): void
  onResize(listener: (width: number, height: number) => void): void
  onContext(listener: (lost: boolean) => void): void
  dispose(): void
}

/** Pause presentation on hidden documents or context loss. `area` is the part of the canvas most of the drawing fills. */
export function createStage(container: HTMLElement, area = container): Stage {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  // Bound fill cost also on large high-DPI displays. Empty sky around the drawing costs next to nothing.
  const pixelRatio = () =>
    Math.min(
      window.devicePixelRatio || 1,
      1.5,
      Math.sqrt(1_400_000 / (Math.max(1, area.clientWidth) * Math.max(1, area.clientHeight))),
    )
  const canvas = renderer.domElement
  canvas.style.display = 'block'
  canvas.style.width = '100%'
  canvas.style.height = '100%'
  container.appendChild(canvas)

  const size = { width: Math.max(1, container.clientWidth), height: Math.max(1, container.clientHeight) }
  renderer.setPixelRatio(pixelRatio())
  renderer.setSize(size.width, size.height, false)

  // The area can also move within an unchanged canvas.
  const placeOf = (element: HTMLElement) => {
    const { left, top, width, height } = element.getBoundingClientRect()
    return [left, top, width, height].join()
  }
  let place = placeOf(area)

  const resizeListeners = new Set<(w: number, h: number) => void>()
  const contextListeners = new Set<(lost: boolean) => void>()
  let frame: Frame | null = null
  let retired = false

  const resize = () => {
    if (!frame) return
    const width = Math.max(1, container.clientWidth)
    const height = Math.max(1, container.clientHeight)
    const ratio = pixelRatio()
    const same = width === size.width && height === size.height && renderer.getPixelRatio() === ratio
    const before = place
    place = placeOf(area)
    if (same && place === before) return
    if (!same) {
      size.width = width
      size.height = height
      renderer.setPixelRatio(ratio)
      renderer.setSize(width, height, false)
    }
    for (const listener of resizeListeners) listener(width, height)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(container)
  if (area !== container) observer.observe(area)
  window.addEventListener('resize', resize)

  let last: number | null = null
  const loop = (now: number) => {
    if (!frame) return
    const dt = last === null ? 0 : Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now
    frame(dt)
  }
  const setFrame = (next: Frame | null) => {
    if (retired || next === frame) return
    frame = next
    last = null
    // Catch up with resizes missed while hidden before drawing the first frame.
    if (frame) resize()
    renderer.setAnimationLoop(frame ? loop : null)
  }
  const lost = (event: Event) => {
    event.preventDefault()
    if (retired) return
    setFrame(null)
    retired = true
    for (const listener of contextListeners) listener(true)
    // Remove three's own restore handler. Only our canvas listener should request a new world.
    renderer.dispose()
  }
  const restored = () => {
    if (!retired) return
    for (const listener of contextListeners) listener(false)
  }
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', restored)

  return {
    renderer,
    canvas,
    size,
    setFrame,
    onResize: (listener) => void resizeListeners.add(listener),
    onContext: (listener) => void contextListeners.add(listener),
    dispose() {
      setFrame(null)
      observer.disconnect()
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
      if (!retired) renderer.dispose()
      retired = true
      canvas.remove()
    },
  }
}
