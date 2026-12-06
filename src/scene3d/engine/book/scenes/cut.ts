// A drawn piece with its pockets cut out. The papercraft kit's fromDrawing traces only a drawing's outer edge, so the
// sky between two bamboo culms under their meeting leaves, or between a trunk and its branch, would print as solid
// paper. cutPiece finds every enclosed pocket and hands it to the card as a hole.
import { drawnPiece, type Ctx, type DrawingOptions, type Ink, type LayerOptions, type Outline } from '../../../../vendor/papercraft/paperkit-2d.js'
import { SHADOW } from '../../palette'
import type { Piece } from './kit'

const CUT_INK: Ink = (_c, how) => (how === 'print' ? 'rgba(0,0,0,0)' : '#000')

/**
 * `bleed`: the card spans the page and its drawing runs past the sides on purpose (a ridge, the sea), so it is cut
 * flush there. Every drawing is cut at its fold line (y = 0): stones and swells sit on it, nothing hangs below.
 * `backing`: printed under everything, it shows only in the pockets too small to cut (a chink between leaves), where
 * bare paper would glint; night shadow reads as the sky behind.
 */
export function cutPiece(
  draw: (g: Ctx, ink: Ink) => void,
  options: DrawingOptions & { finish?: boolean; layered?: boolean; layer?: LayerOptions; minHole?: number; bleed?: boolean; backing?: string },
): Piece {
  const { w = 2, h = 2, bleed = false, backing = SHADOW } = options
  const clipped = (g: Ctx, ink: Ink) => {
    g.save()
    g.beginPath()
    const side = bleed ? w / 2 : w
    g.rect(-side, 0, side * 2, h * 2)
    g.clip()
    g.fillStyle = ink(backing, 'print')
    g.fillRect(-side, 0, side * 2, h * 2)
    draw(g, ink)
    g.restore()
  }
  const [outline, paint] = drawnPiece(clipped, options)
  // The outline is traced on the drawing as is, the pockets on the paper grown by a pixel: where a gap is a pixel or
  // two wide (a trunk stopping just short of its crown) the outline already runs through it and leaves the pocket
  // outside the card, open. A hole the outline does not wholly enclose would wreck the card's triangulation (a stray
  // sheet of blank paper across the pocket), so only the pockets inside the outline are cut.
  const holes = holesOf((g) => clipped(g, CUT_INK), options).filter((hole) => hole.every(([x, y]) => insideOutline(outline, x, y)))
  return holes.length ? [outline, paint, holes] : [outline, paint]
}

/**
 * The pockets a drawing encloses, as outlines in its units. The paper is first grown by a print pixel: that closes the
 * hairline gaps the card's simplified outline bridges anyway (it strays up to 0.8 px), so a pocket does not leak out
 * through one. cutPiece then keeps only the pockets the outline encloses.
 */
export function holesOf(
  draw: (g: Ctx) => void,
  { w = 2, h = 2, res = 80, simplify = 0.8, minHole = 0.03 }: DrawingOptions & { minHole?: number },
): Outline[] {
  const pad = 2
  const grow = 1
  const W = Math.ceil(w * res) + pad * 2
  const H = Math.ceil(h * res) + pad * 2
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const g = canvas.getContext('2d', { willReadFrequently: true })
  if (!g) return []
  g.setTransform(res, 0, 0, -res, pad + (w / 2) * res, H - pad)
  g.fillStyle = '#000'
  draw(g)
  const data = g.getImageData(0, 0, W, H).data
  const solid = new Uint8Array(W * H)
  for (let i = 0; i < W * H; i += 1) solid[i] = data[i * 4 + 3] > 127 ? 1 : 0

  // the paper grown by `grow` pixels (a square neighbourhood: a row pass, then a column pass)
  const rows = new Uint8Array(W * H)
  for (let y = 0; y < H; y += 1)
    for (let x = 0; x < W; x += 1) {
      let on = 0
      for (let dx = -grow; dx <= grow && !on; dx += 1) {
        const nx = x + dx
        if (nx >= 0 && nx < W && solid[y * W + nx]) on = 1
      }
      rows[y * W + x] = on
    }
  const paper = new Uint8Array(W * H)
  for (let y = 0; y < H; y += 1)
    for (let x = 0; x < W; x += 1) {
      let on = 0
      for (let dy = -grow; dy <= grow && !on; dy += 1) {
        const ny = y + dy
        if (ny >= 0 && ny < H && rows[ny * W + x]) on = 1
      }
      paper[y * W + x] = on
    }

  // the outside: open space reachable from the border (4-connected; the paper is traced 8-connected)
  const OUTSIDE = -1
  const label = new Int32Array(W * H)
  const stack: number[] = []
  const seed = (i: number) => {
    if (!paper[i] && !label[i]) {
      label[i] = OUTSIDE
      stack.push(i)
    }
  }
  for (let x = 0; x < W; x += 1) {
    seed(x)
    seed((H - 1) * W + x)
  }
  for (let y = 0; y < H; y += 1) {
    seed(y * W)
    seed(y * W + W - 1)
  }
  const flood = (mark: number) => {
    let n = 0
    while (stack.length) {
      const p = stack.pop()!
      n += 1
      const x = p % W
      const y = (p - x) / W
      for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1]) {
        if (q >= 0 && !paper[q] && !label[q]) {
          label[q] = mark
          stack.push(q)
        }
      }
    }
    return n
  }
  flood(OUTSIDE)

  // pockets: the open space left over
  const holes: Outline[] = []
  const minPixels = minHole * res * res
  let next = 0
  for (let i = 0; i < W * H; i += 1) {
    if (paper[i] || label[i]) continue
    next += 1
    label[i] = next
    stack.push(i)
    if (flood(next) < minPixels) continue
    // i is the pocket's first pixel in scan order: where its boundary trace starts
    const mark = next
    const loop = traceFrom(i % W, Math.floor(i / W), W, H, (x, y) => label[y * W + x] === mark)
    if (loop.length < 8 || Math.abs(loopArea(loop)) < minPixels / 3) continue
    holes.push(simplifyLoop(loop, simplify).map(([px, py]) => [(px + 0.5 - pad) / res - w / 2, (H - pad - (py + 0.5)) / res]))
  }
  return holes
}

/**
 * The boundary of a pixel region, from its first pixel in scan order (Moore-neighbour tracing, as the kit's
 * fromDrawing does): only the region's edge is visited, never the whole raster.
 */
function traceFrom(sx: number, sy: number, W: number, H: number, inMask: (x: number, y: number) => boolean): Array<[number, number]> {
  const N = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]] as const
  const out: Array<[number, number]> = [[sx, sy]]
  let cx = sx
  let cy = sy
  let dir = 7
  let guard = W * H * 4
  do {
    let found = false
    for (let k = 0; k < 8; k += 1) {
      const nd = (dir + 6 + k) % 8
      const nx = cx + N[nd][0]
      const ny = cy + N[nd][1]
      if (nx >= 0 && ny >= 0 && nx < W && ny < H && inMask(nx, ny)) {
        cx = nx
        cy = ny
        dir = nd
        found = true
        break
      }
    }
    if (!found) break
    out.push([cx, cy])
  } while ((cx !== sx || cy !== sy) && --guard > 0)
  return out
}

function simplifyLoop(loop: Array<[number, number]>, e: number): Array<[number, number]> {
  const rdp = (pts: Array<[number, number]>): Array<[number, number]> => {
    if (pts.length < 3) return pts
    const [ax, ay] = pts[0]
    const [bx, by] = pts[pts.length - 1]
    const L = Math.hypot(bx - ax, by - ay) || 1
    let dmax = 0
    let idx = 0
    for (let i = 1; i < pts.length - 1; i += 1) {
      const d = Math.abs((bx - ax) * (ay - pts[i][1]) - (ax - pts[i][0]) * (by - ay)) / L
      if (d > dmax) {
        dmax = d
        idx = i
      }
    }
    return dmax > e ? [...rdp(pts.slice(0, idx + 1)).slice(0, -1), ...rdp(pts.slice(idx))] : [pts[0], pts[pts.length - 1]]
  }
  const [sx, sy] = loop[0]
  let far = 0
  let fd = -1
  loop.forEach(([x, y], i) => {
    const d = (x - sx) ** 2 + (y - sy) ** 2
    if (d > fd) {
      fd = d
      far = i
    }
  })
  return [...rdp(loop.slice(0, far + 1)).slice(0, -1), ...rdp(loop.slice(far))].slice(0, -1)
}

function insideOutline(pts: Outline, x: number, y: number) {
  let inside = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
    const [xi, yi] = pts[i]
    const [xj, yj] = pts[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

function loopArea(loop: ReadonlyArray<readonly [number, number]>) {
  let a = 0
  for (let i = 0; i < loop.length; i += 1) {
    const [x0, y0] = loop[i]
    const [x1, y1] = loop[(i + 1) % loop.length]
    a += x0 * y1 - x1 * y0
  }
  return a / 2
}
