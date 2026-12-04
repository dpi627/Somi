import { rng } from '../world/rng'

/**
 * The paper fibre, drawn once at start-up into a transparent seamless tile (papercraft paper-ui §3): soft blotches,
 * short curved fibres in light and dark, and a few specks. It is laid over printed surfaces as a plain background
 * image, so animated layers never run a live noise filter.
 */
export function drawFibreTile(size = 256, seed = 7): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) return null
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const g = canvas.getContext('2d')
  if (!g) return null

  const r = rng(seed)
  const u = size / 100
  // Draw each mark nine times (tile offsets) so the tile wraps without a seam
  const wrap = (draw: (ox: number, oy: number) => void) => {
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) draw(ox, oy)
  }

  for (let i = 0; i < 46; i += 1) {
    const x = r() * size
    const y = r() * size
    const rad = (8 + r() * 22) * u
    const light = r() < 0.5
    const colour = light ? 'rgba(251,244,226,0.05)' : 'rgba(60,44,30,0.05)'
    wrap((ox, oy) => {
      const grad = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad)
      grad.addColorStop(0, colour)
      grad.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = grad
      g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2)
    })
  }

  const fibres = Math.round((size * size) / 300)
  g.lineCap = 'round'
  for (let i = 0; i < fibres; i += 1) {
    const x = r() * size
    const y = r() * size
    const len = (0.5 + r() * 1.9) * u
    const a = r() * Math.PI
    const bend = (r() - 0.5) * 0.6 * len
    const light = r() < 0.55
    g.strokeStyle = light ? `rgba(253,247,232,${0.08 + r() * 0.16})` : `rgba(70,52,36,${0.05 + r() * 0.1})`
    g.lineWidth = (0.05 + r() * 0.1) * u
    const dx = Math.cos(a) * len
    const dy = Math.sin(a) * len
    wrap((ox, oy) => {
      g.beginPath()
      g.moveTo(x + ox, y + oy)
      g.quadraticCurveTo(x + ox + dx / 2 - dy * 0.3 + bend, y + oy + dy / 2 + dx * 0.3, x + ox + dx, y + oy + dy)
      g.stroke()
    })
  }

  for (let i = 0; i < fibres / 3; i += 1) {
    const x = r() * size
    const y = r() * size
    g.fillStyle = `rgba(80,58,38,${0.05 + r() * 0.12})`
    g.fillRect(x, y, 0.12 * u + 0.6, 0.12 * u + 0.6)
  }
  return canvas
}

/** Sets `--paper-fibre` on the document root once; does nothing where there is no canvas (tests, very old browsers). */
export function installPaperFibre(root: HTMLElement = document.documentElement): void {
  if (root.style.getPropertyValue('--paper-fibre')) return
  try {
    const tile = drawFibreTile()
    if (tile) root.style.setProperty('--paper-fibre', `url(${tile.toDataURL('image/png')})`)
  } catch {
    // A canvas that cannot export (a locked-down browser) just leaves the paper smooth
  }
}
