import * as THREE from 'three'

export interface Stage {
  readonly renderer: THREE.WebGLRenderer
  readonly canvas: HTMLCanvasElement
  /** Drawing size in CSS pixels. */
  readonly size: { width: number; height: number }
  onResize(listener: (width: number, height: number) => void): void
  onContext(listener: (lost: boolean) => void): void
  dispose(): void
}

/**
 * The WebGL canvas, made inside `container` and sized to it. No antialiasing on the canvas itself: the paper lens
 * renders into its own multisampled target. Shadows use the basic path, which the papercraft kit patches into soft
 * contact-hardening shadows.
 */
export function createStage(container: HTMLElement): Stage {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.BasicShadowMap
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  const canvas = renderer.domElement
  canvas.style.display = 'block'
  canvas.style.width = '100%'
  canvas.style.height = '100%'
  container.appendChild(canvas)

  const size = { width: Math.max(1, container.clientWidth), height: Math.max(1, container.clientHeight) }
  renderer.setSize(size.width, size.height, false)

  const resizeListeners = new Set<(w: number, h: number) => void>()
  const contextListeners = new Set<(lost: boolean) => void>()

  const resize = () => {
    const width = Math.max(1, container.clientWidth)
    const height = Math.max(1, container.clientHeight)
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    if (width === size.width && height === size.height && renderer.getPixelRatio() === ratio) return
    size.width = width
    size.height = height
    renderer.setPixelRatio(ratio)
    renderer.setSize(width, height, false)
    for (const listener of resizeListeners) listener(width, height)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(container)
  window.addEventListener('resize', resize)

  const lost = (event: Event) => {
    event.preventDefault()
    for (const listener of contextListeners) listener(true)
  }
  const restored = () => {
    for (const listener of contextListeners) listener(false)
  }
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', restored)

  return {
    renderer,
    canvas,
    size,
    onResize: (listener) => void resizeListeners.add(listener),
    onContext: (listener) => void contextListeners.add(listener),
    dispose() {
      observer.disconnect()
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
      renderer.setAnimationLoop(null)
      renderer.dispose()
      canvas.remove()
    },
  }
}
