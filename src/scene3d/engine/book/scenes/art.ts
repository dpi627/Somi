// Drawing helpers the five spreads share. Everything draws in card units (y up, x centred on the card) with fills only.
// P.parts cuts one paper layer per fill() call, so the *Path helpers only add sub-paths: build a whole row of trees
// into one path and fill it once (one layer, one shadow), not once per tree. Every sub-path winds the same way
// (counter-clockwise), so overlaps join under the nonzero rule instead of punching holes.
import { drawnPiece, draw2 as D2, type Ctx, type Painter, type Rand } from '../../../../vendor/papercraft/paperkit-2d.js'
import { NIGHT } from '../../palette'
import type { Piece } from './kit'

export type Pt = readonly [number, number]
type Region = { x0: number; y0: number; x1: number; y1: number }

/** Fills what `build` adds as one cut layer. */
export function fillShape(g: Ctx, color: string, build: () => void) {
  g.fillStyle = color
  g.beginPath()
  build()
  g.fill()
}

const signedArea = (pts: readonly Pt[]) => {
  let a = 0
  for (let i = 0; i < pts.length; i += 1) {
    const [x0, y0] = pts[i]
    const [x1, y1] = pts[(i + 1) % pts.length]
    a += x0 * y1 - x1 * y0
  }
  return a / 2
}

export function polyPath(g: Ctx, pts: readonly Pt[]) {
  const p = signedArea(pts) < 0 ? [...pts].reverse() : pts
  g.moveTo(p[0][0], p[0][1])
  for (let i = 1; i < p.length; i += 1) g.lineTo(p[i][0], p[i][1])
  g.closePath()
}

export function ellPath(g: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) {
  g.moveTo(x + Math.cos(rot) * rx, y + Math.sin(rot) * rx)
  g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2)
  g.closePath()
}

export function rectPath(g: Ctx, x: number, y: number, w: number, h: number) {
  polyPath(g, [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ])
}

/** A leaf: a pointed oval from its stalk (x, y), L long, pointing at angle a. */
export function leafPath(g: Ctx, x: number, y: number, L: number, a: number, wf = 0.28) {
  const n = 10
  const pts: Pt[] = []
  for (let i = 0; i <= n; i += 1) {
    const t = i / n
    pts.push([t * L, Math.sin(t * Math.PI) * L * wf * 0.5])
  }
  for (let i = n - 1; i > 0; i -= 1) {
    const t = i / n
    pts.push([t * L, -Math.sin(t * Math.PI) * L * wf * 0.5])
  }
  const c = Math.cos(a)
  const s = Math.sin(a)
  polyPath(
    g,
    pts.map(([px, py]) => [x + px * c - py * s, y + px * s + py * c] as const),
  )
}

/** The height of a ridge line at x (linear between its points). */
export function heightAt(pts: readonly Pt[], x: number) {
  if (x <= pts[0][0]) return pts[0][1]
  for (let i = 0; i < pts.length - 1; i += 1) {
    const [x0, y0] = pts[i]
    const [x1, y1] = pts[i + 1]
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
  }
  return pts[pts.length - 1][1]
}

/** A ridge line through [x, y] points, closed down to y = 0: mountains, banks, the cloud sea's top. */
export function ridgePath(g: Ctx, pts: readonly Pt[], r: Rand, jitter = 0.06, step = 0.22) {
  const out: Pt[] = [[pts[0][0], 0]]
  for (let i = 0; i < pts.length - 1; i += 1) {
    const [x0, y0] = pts[i]
    const [x1, y1] = pts[i + 1]
    const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step))
    for (let k = 0; k < n; k += 1) {
      const t = k / n
      out.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + (k ? (r() - 0.5) * jitter : 0)])
    }
  }
  const [xl, yl] = pts[pts.length - 1]
  out.push([xl, yl], [xl, 0])
  polyPath(g, out)
}

/** A conifer (檜木, 冷杉): stacked tiers on a short trunk, foot at (x, y). */
export function coniferPath(g: Ctx, x: number, y: number, h: number, w: number, tiers = 4) {
  rectPath(g, x - w * 0.07, y - 0.05, w * 0.14, h * 0.26)
  for (let i = 0; i < tiers; i += 1) {
    const t = i / tiers
    const base = y + h * (0.16 + t * 0.62)
    const half = (w / 2) * (1 - t * 0.55)
    polyPath(g, [
      [x - half, base],
      [x + half, base],
      [x + half * 0.15, base + h * 0.3],
      [x, base + h * 0.36],
      [x - half * 0.15, base + h * 0.3],
    ])
  }
}

/** A broadleaf crown: round lobes around a centre at (x, y), w across, h tall. */
export function crownPath(g: Ctx, r: Rand, x: number, y: number, w: number, h: number, lobes = 7) {
  ellPath(g, x, y, w * 0.36, h * 0.36)
  for (let i = 0; i < lobes; i += 1) {
    const a = (i / (lobes - 1)) * Math.PI * 1.1 - 0.05
    ellPath(g, x + Math.cos(a) * w * 0.3, y + Math.sin(a) * h * 0.22 - h * 0.05, w * (0.2 + r() * 0.07), h * (0.24 + r() * 0.06))
  }
}

/** A bamboo culm, tapering as it leans. */
export function culmPath(g: Ctx, x: number, h: number, w: number, lean = 0) {
  polyPath(g, [
    [x - w / 2, 0],
    [x + w / 2, 0],
    [x + w * 0.38 + lean * h, h],
    [x - w * 0.38 + lean * h, h],
  ])
}

/** Bamboo leaf sprays up the top half of a culm. */
export function bambooLeavesPath(g: Ctx, r: Rand, x: number, h: number, lean = 0) {
  for (let y = h * 0.45; y < h; y += 0.45 + r() * 0.45) {
    const side = r() < 0.5 ? -1 : 1
    const bx = x + lean * y
    for (let k = 0; k < 3; k += 1) leafPath(g, bx, y, 0.6 + r() * 0.35, (side > 0 ? 0.1 : Math.PI - 0.1) + side * ((k - 1) * 0.32 - 0.35), 0.24)
  }
}

/** A grass or reed tuft: a fan of tapered blades from (x, 0). */
export function tuftPath(g: Ctx, r: Rand, x: number, h: number, n = 7, spread = 0.7) {
  for (let i = 0; i < n; i += 1) {
    const t = n > 1 ? i / (n - 1) - 0.5 : 0
    const lean = t * spread + (r() - 0.5) * 0.15
    const len = h * (0.65 + r() * 0.35) * (1 - Math.abs(t) * 0.4)
    const w = 0.06 + r() * 0.03
    polyPath(g, [
      [x + t * 0.4 - w, 0],
      [x + t * 0.4 + w, 0],
      [x + t * 0.4 + lean * len + 0.01, len],
    ])
  }
}

/** A row of rounded stones along y = 0 (a creek bank, a weir). Returns their centres for highlights. */
export function stoneRowPath(g: Ctx, r: Rand, x0: number, x1: number, h: number) {
  const out: Array<[number, number, number, number]> = []
  for (let x = x0; x < x1; ) {
    const w = h * (0.9 + r() * 0.9)
    const ry = h * (0.5 + r() * 0.35)
    ellPath(g, x + w / 2, h * 0.36, w * 0.56, ry)
    out.push([x + w / 2, h * 0.36, w * 0.56, ry])
    x += w * 0.82
  }
  return out
}

/** The fold tab a multi-part card stands on: keeps the cut one piece. */
export function footPath(g: Ctx, x0: number, x1: number, h = 0.22) {
  rectPath(g, x0, 0, x1 - x0, h)
}

// ---- flat prints (sky and ground sheets) ----

export function rgba(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}

/** A wash from bottom to top over the whole print, through extra stops [0..1, colour]. */
export function wash(P: Painter, low: string, top: string, stops: ReadonlyArray<readonly [number, string]> = []) {
  P.draw((g) => {
    const gradient = g.createLinearGradient(0, P.box.y0, 0, P.box.y1)
    gradient.addColorStop(0, low)
    for (const [at, color] of stops) gradient.addColorStop(at, color)
    gradient.addColorStop(1, top)
    g.fillStyle = gradient
    g.fillRect(P.box.x0 - 0.1, P.box.y0 - 0.1, P.box.w + 0.2, P.box.h + 0.2)
  })
}

/** A soft round pool of colour (a halo, a puddle of light, a damp patch). */
export function pool(g: Ctx, x: number, y: number, rx: number, ry: number, color: string, alpha: number) {
  g.save()
  g.translate(x, y)
  g.scale(1, ry / rx)
  const gradient = g.createRadialGradient(0, 0, 0, 0, 0, rx)
  gradient.addColorStop(0, rgba(color, alpha))
  gradient.addColorStop(1, rgba(color, 0))
  g.fillStyle = gradient
  g.fillRect(-rx, -rx, rx * 2, rx * 2)
  g.restore()
}

/** Soft blotches of a few colours over a region: moss, damp, the mottling of a hand-printed ground. */
export function mottle(g: Ctx, r: Rand, region: Region, colors: readonly string[], n: number, size: readonly [number, number], alpha: number) {
  for (let i = 0; i < n; i += 1) {
    const s = size[0] + r() * (size[1] - size[0])
    pool(g, region.x0 + r() * (region.x1 - region.x0), region.y0 + r() * (region.y1 - region.y0), s, s * (0.5 + r() * 0.5), colors[i % colors.length], alpha)
  }
}

/** Printed stars: mostly pinpricks, a few brighter ones with a soft cross. */
export function stars(
  g: Ctx,
  r: Rand,
  n: number,
  region: Region,
  { size = 0.045, colors = ['#f6ecd6', '#fff1c8', '#d6e0ff'], avoid }: { size?: number; colors?: string[]; avoid?: (x: number, y: number) => boolean } = {},
) {
  for (let i = 0; i < n; i += 1) {
    const x = region.x0 + r() * (region.x1 - region.x0)
    const y = region.y0 + r() * (region.y1 - region.y0)
    const s = size * (0.45 + r() ** 4 * 2.2)
    const a = 0.45 + r() * 0.55
    const c = colors[Math.floor(r() * colors.length)]
    if (avoid?.(x, y)) continue
    g.globalAlpha = a
    g.fillStyle = c
    D2.ell(g, x, y, s, s)
    if (s > size * 1.5) {
      g.globalAlpha = a * 0.45
      D2.ell(g, x, y, s * 3.4, s * 0.22)
      D2.ell(g, x, y, s * 0.22, s * 3.4)
    }
  }
  g.globalAlpha = 1
}

/** A soft glow where a light stands in front of the sky (the moon card, a lantern). */
export function halo(g: Ctx, x: number, y: number, rad: number) {
  pool(g, x, y, rad * 4.4, rad * 4.4, NIGHT.moonGlow, 0.2)
  pool(g, x, y, rad * 2, rad * 2, NIGHT.moon, 0.22)
}

function maria(g: Ctx, x: number, y: number, rad: number) {
  ellPath(g, x - rad * 0.3, y + rad * 0.25, rad * 0.32, rad * 0.24, 0.4)
  ellPath(g, x + rad * 0.2, y + rad * 0.38, rad * 0.2, rad * 0.16)
  ellPath(g, x + rad * 0.28, y - rad * 0.22, rad * 0.26, rad * 0.2, -0.3)
  ellPath(g, x - rad * 0.18, y - rad * 0.42, rad * 0.12, rad * 0.1)
}

/** A drawn piece whose `lit` areas glow (lit windows, lamps, lanterns, the moon). */
export function withGlow(piece: Piece, lit: (g: Ctx) => void): Piece {
  return [
    piece[0],
    (P) => {
      piece[1](P)
      P.glow((g) => {
        g.beginPath()
        lit(g)
        g.fill()
      })
    },
    piece[2],
  ]
}

/**
 * The moon on a paper stalk, a real pop-up book's trick: it stands on the back fold, its stalk hidden behind the far
 * card, and floats against the sky page. Its disc glows, so out of focus it blooms into the lens.
 */
export function moonOnStalk(height: number, rad: number): Piece {
  const cy = height - rad
  const piece = drawnPiece(
    (g, ink) => {
      fillShape(g, ink('#cdb687'), () => rectPath(g, -0.07, 0, 0.14, cy))
      fillShape(g, ink(NIGHT.moon), () => ellPath(g, 0, cy, rad, rad))
      fillShape(g, ink('#ddd3b8', 'print'), () => maria(g, 0, cy, rad))
    },
    { w: rad * 2.3, h: height + 0.1, name: 'moon', finish: false },
  )
  return withGlow(piece, (g) => ellPath(g, 0, cy, rad * 0.97, rad * 0.97))
}
