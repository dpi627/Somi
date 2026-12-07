// The book's outside: a cloth-bound storybook cover with gold tooling, and the satin bookmark ribbon. No lettering:
// nothing on the desk is written (the cover's name is spoken by its hotspot instead).
import { rng, type Ctx, type Paint } from '../../../vendor/papercraft/paperkit-2d.js'
import { ACCENT, CORE, LIGHT } from '../palette'

const CLOTH = '#2f4372'
const GOLD = '#d4ad62'
const GOLD_DEEP = '#a8823e'
const MOON = '#efd9a0'

function star(g: Ctx, x: number, y: number, r: number) {
  g.beginPath()
  for (let i = 0; i < 10; i += 1) {
    const a = Math.PI / 2 + (i * Math.PI) / 5
    const k = i % 2 === 0 ? r : r * 0.45
    if (i === 0) g.moveTo(x + Math.cos(a) * k, y + Math.sin(a) * k)
    else g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k)
  }
  g.closePath()
  g.fill()
}

/** A crescent: the disc (x, y, R) less a disc of radius r whose centre is (dx, dy) from it. */
function crescent(g: Ctx, x: number, y: number, R: number, dx: number, dy: number, r: number) {
  const d = Math.hypot(dx, dy)
  const phi = Math.atan2(dy, dx)
  const alpha = Math.acos((R * R + d * d - r * r) / (2 * R * d))
  const beta = Math.acos((r * r + d * d - R * R) / (2 * r * d))
  g.beginPath()
  g.arc(x, y, R, phi + alpha, phi + Math.PI * 2 - alpha, false)
  g.arc(x + dx, y + dy, r, phi + Math.PI + beta, phi + Math.PI - beta, true)
  g.closePath()
  g.fill()
}

/** A Greek key band (the meander) between x0 and x1, `h` tall, its bottom at y. */
function meander(g: Ctx, x0: number, x1: number, y: number, h: number) {
  const u = h / 4
  const step = h * 1.25
  g.beginPath()
  for (let x = x0; x + step <= x1 + 1e-6; x += step) {
    g.moveTo(x, y)
    g.lineTo(x + step, y)
    g.moveTo(x + u * 0.5, y)
    g.lineTo(x + u * 0.5, y + h)
    g.lineTo(x + step - u * 0.5, y + h)
    g.lineTo(x + step - u * 0.5, y + u)
    g.lineTo(x + u * 2, y + u)
    g.lineTo(x + u * 2, y + u * 2.6)
  }
  g.moveTo(x0, y + h + u * 0.6)
  g.lineTo(x1, y + h + u * 0.6)
  g.stroke()
}

/** A tung blossom (the corners' ornament): five cream petals and a rosy heart, two leaves under it. */
function blossom(g: Ctx, ink: (c: string, how?: 'print') => string, x: number, y: number, r: number, turn: number) {
  g.fillStyle = ink('#6f8a5a')
  for (const s of [-1, 1]) {
    g.beginPath()
    g.ellipse(x + s * r * 0.95, y - r * 0.55, r * 0.62, r * 0.26, s * 0.5, 0, Math.PI * 2)
    g.fill()
  }
  g.fillStyle = ink('#f6ecd6')
  for (let i = 0; i < 5; i += 1) {
    const a = turn + (i * Math.PI * 2) / 5
    g.beginPath()
    g.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5, r * 0.4, a, 0, Math.PI * 2)
    g.fill()
  }
  g.fillStyle = ink('#d9786a', 'print')
  g.beginPath()
  g.arc(x, y, r * 0.22, 0, Math.PI * 2)
  g.fill()
}

/**
 * The cover's outer face, `w` across and `h` from the reader's edge (y = 0) to the spine (y = h): navy cloth, a gold
 * double rule with a tung blossom in each corner, a Greek key band along both short sides of the field, a crescent
 * moon set where it rises behind Somi's head in the cover view (`halo`), and a scatter of gold stars.
 */
export function coverPrint(w: number, h: number, halo: { x: number; y: number }): Paint {
  return (P) => {
    P.fill(CLOTH)
    // the cloth: a quiet mottle, a little lighter where hands have rubbed it
    P.draw((g) => {
      const r = rng(83)
      for (let i = 0; i < 260; i += 1) {
        g.fillStyle = r() < 0.5 ? '#3a4f84' : '#283a66'
        g.globalAlpha = 0.18 + r() * 0.2
        g.beginPath()
        g.ellipse(-w / 2 + r() * w, r() * h, 0.2 + r() * 0.6, 0.1 + r() * 0.3, r() * Math.PI, 0, Math.PI * 2)
        g.fill()
      }
      g.globalAlpha = 1
    })
    // gold tooling: a double rule and the key bands
    P.draw((g) => {
      g.strokeStyle = GOLD
      g.lineJoin = 'miter'
      g.lineWidth = 0.11
      g.strokeRect(-w / 2 + 0.7, 0.7, w - 1.4, h - 1.4)
      g.lineWidth = 0.05
      g.strokeRect(-w / 2 + 0.98, 0.98, w - 1.96, h - 1.96)
      g.lineWidth = 0.075
      meander(g, -w / 2 + 2.1, w / 2 - 2.1, 1.35, 0.5)
      g.save()
      g.translate(0, h)
      g.scale(1, -1)
      meander(g, -w / 2 + 2.1, w / 2 - 2.1, 1.35, 0.5)
      g.restore()
    })
    P.parts((g, ink) => {
      // the crescent, behind Somi's head
      g.fillStyle = ink(MOON)
      crescent(g, halo.x, halo.y, 2.1, 0.95, 0.55, 1.75)
      // corner blossoms
      for (const [x, y, turn] of [
        [-w / 2 + 0.84, 0.84, 0.2],
        [w / 2 - 0.84, 0.84, 0.9],
        [-w / 2 + 0.84, h - 0.84, 1.5],
        [w / 2 - 0.84, h - 0.84, 0.5],
      ] as const)
        blossom(g, ink, x, y, 0.42, turn)
      // gold stars, kept clear of the moon and of Somi's feet
      g.fillStyle = ink(GOLD)
      const r = rng(91)
      let placed = 0
      for (let tries = 0; placed < 15 && tries < 400; tries += 1) {
        const x = -w / 2 + 2 + r() * (w - 4)
        const y = 2.4 + r() * (h - 4.8)
        if (Math.hypot(x - halo.x, y - halo.y) < 2.9) continue
        if (Math.hypot(x - halo.x, y - (halo.y - 4)) < 1.8) continue
        star(g, x, y, 0.14 + r() * 0.2)
        placed += 1
      }
    })
    P.draw((g) => {
      const r = rng(97)
      g.fillStyle = GOLD_DEEP
      for (let i = 0; i < 40; i += 1) {
        g.beginPath()
        g.arc(-w / 2 + 1.6 + r() * (w - 3.2), 2.2 + r() * (h - 4.4), 0.03 + r() * 0.04, 0, Math.PI * 2)
        g.fill()
      }
    })
    P.innerShade('#141c48', { alpha: 0.35, blurPx: 18 })
  }
}

/** The bookmark ribbon: red satin with darker selvedges and a woven gold stripe, cut to a swallowtail. Drawn along y. */
export const ribbonPrint: Paint = (P) => {
  P.fill(ACCENT)
  P.draw((g) => {
    const { x0, x1, y0, y1 } = P.box
    const w = x1 - x0
    g.fillStyle = '#8e3b35'
    g.fillRect(x0, y0, w * 0.14, y1 - y0)
    g.fillRect(x1 - w * 0.14, y0, w * 0.14, y1 - y0)
    g.fillStyle = LIGHT
    g.globalAlpha = 0.8
    g.fillRect(-w * 0.07, y0, w * 0.14, y1 - y0)
    g.globalAlpha = 0.25
    g.fillStyle = CORE
    for (let y = y0; y < y1; y += 0.12) g.fillRect(x0 + w * 0.18, y, w * 0.64, 0.035)
    g.globalAlpha = 1
  })
}
