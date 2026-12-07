/** Seeded randomness and hand-cut outlines for the printed scene pieces. Everything is computed once per module. */

export function rng(seed: number): () => number {
  let a = seed >>> 0 || 0x9e3779b9
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const f = (n: number) => Math.round(n * 10) / 10

/** A smooth closed path through points (Catmull-Rom as cubic Béziers): a scissor-cut curve, never a ruler line. */
export function smoothPath(points: readonly (readonly [number, number])[], closed = true): string {
  const n = points.length
  if (n < 2) return ''
  const p = (i: number) => points[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))]
  let d = `M${f(points[0][0])} ${f(points[0][1])}`
  const last = closed ? n : n - 1
  for (let i = 0; i < last; i += 1) {
    const [x0, y0] = p(i - 1)
    const [x1, y1] = p(i)
    const [x2, y2] = p(i + 1)
    const [x3, y3] = p(i + 2)
    d += `C${f(x1 + (x2 - x0) / 6)} ${f(y1 + (y2 - y0) / 6)} ${f(x2 - (x3 - x1) / 6)} ${f(y2 - (y3 - y1) / 6)} ${f(x2)} ${f(y2)}`
  }
  return closed ? d + 'Z' : d
}

/**
 * A ridge card: a hand-cut skyline from left to right with `peaks` summits, standing on a straight hinge at `baseY`
 * (the fold is the one straight edge a pop-up card has).
 */
export function ridgePath(seed: number, baseY: number, topY: number, peaks: number, jag = 0.18): string {
  const r = rng(seed)
  const pts: [number, number][] = []
  const steps = peaks * 4
  for (let i = 0; i <= steps; i += 1) {
    const x = -12 + (384 * i) / steps
    const phase = (i / steps) * peaks * Math.PI * 2 + r() * 0.4
    const wave = 0.5 - 0.5 * Math.cos(phase)
    const y = topY + (baseY - topY) * (0.25 + 0.6 * (1 - wave) + (r() - 0.5) * jag)
    pts.push([x + (r() - 0.5) * 6, y])
  }
  const top = smoothPath(pts, false)
  return `${top}L372 ${baseY}L-12 ${baseY}Z`
}

/** A roughly round piece (a stone, a moon, a blossom centre), cut by hand: radius wobbles a few percent. */
export function roughCircle(cx: number, cy: number, rx: number, ry: number, seed: number, wobble = 0.06): string {
  const r = rng(seed)
  const pts: [number, number][] = []
  const n = 9
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2
    const k = 1 + (r() - 0.5) * 2 * wobble
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k])
  }
  return smoothPath(pts)
}

/** Scattered points in a box, jittered on a grid so they never clump into a stamp. */
export function scatter(seed: number, count: number, x0: number, y0: number, x1: number, y1: number): [number, number, number][] {
  const r = rng(seed)
  const cols = Math.ceil(Math.sqrt((count * (x1 - x0)) / Math.max(1, y1 - y0)))
  const rows = Math.ceil(count / cols)
  const out: [number, number, number][] = []
  for (let i = 0; i < count; i += 1) {
    const c = i % cols
    const row = Math.floor(i / cols)
    const x = x0 + ((c + 0.15 + r() * 0.7) / cols) * (x1 - x0)
    const y = y0 + ((row + 0.15 + r() * 0.7) / rows) * (y1 - y0)
    out.push([f(x), f(y), r()])
  }
  return out
}
