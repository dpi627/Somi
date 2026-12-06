import { pathLine, rng, type Ctx } from '../../../../vendor/papercraft/paperkit-2d.js'
import type { Kit } from '../../types'
import { treeFrog } from '../animals/frog'
import {
  crownPath,
  ellPath,
  fillShape,
  footPath,
  halo,
  heightAt,
  mottle,
  moonOnStalk,
  polyPath,
  rectPath,
  ridgePath,
  stars,
  stoneRowPath,
  tuftPath,
  wash,
  type Pt,
} from './art'
import { cutPiece } from './cut'
import { cardOf, type SceneSpec } from './kit'
import { fallingBlossoms, fireflies, together } from './life'

const MOON = { x: 5.6, height: 10.0, r: 0.72 }

/** Tung blossoms (油桐花): white five-petalled stars with a rosy eye, printed over a crown. */
function blossoms(g: Ctx, r: () => number, cx: number, cy: number, w: number, h: number, n: number, white: string, eye: string) {
  const at: Pt[] = []
  for (let i = 0; i < n; i += 1) {
    const a = r() * Math.PI * 2
    const d = Math.sqrt(r())
    at.push([cx + Math.cos(a) * d * w * 0.48, cy + Math.sin(a) * d * h * 0.4])
  }
  fillShape(g, white, () => {
    for (const [x, y] of at) for (let k = 0; k < 5; k += 1) ellPath(g, x + Math.cos((k / 5) * Math.PI * 2) * 0.08, y + Math.sin((k / 5) * Math.PI * 2) * 0.08, 0.075, 0.075)
  })
  fillShape(g, eye, () => {
    for (const [x, y] of at) ellPath(g, x, y, 0.035, 0.035)
  })
}

/** 螢火溪澗: a broadleaf hillside, tung trees in bloom, a creek winding past the frog's stone, fireflies. */
export function fireflyCreek(kit: Kit): SceneSpec {
  const forest = cutPiece(
    (g, ink) => {
      const r = rng(201)
      const line: Pt[] = [[-9.4, 3.6], [-6.8, 4.6], [-4.0, 3.9], [-1.2, 5.0], [1.6, 4.3], [4.4, 5.3], [7.0, 4.2], [9.4, 4.8]]
      fillShape(g, ink('#3d5b55'), () => {
        ridgePath(g, line, r, 0.1)
        for (let x = -9.0; x <= 9.0; x += 0.75 + r() * 0.4) ellPath(g, x, heightAt(line, x) - 0.05, 0.55 + r() * 0.3, 0.45 + r() * 0.2)
      })
      const near: Pt[] = [[-9.4, 2.2], [-5.5, 2.9], [-2.0, 2.3], [1.5, 3.0], [5.2, 2.4], [9.4, 2.9]]
      fillShape(g, ink('#34514a'), () => {
        ridgePath(g, near, r, 0.08)
        for (let x = -9.0; x <= 9.0; x += 0.7 + r() * 0.35) ellPath(g, x, heightAt(near, x) - 0.05, 0.5 + r() * 0.25, 0.4 + r() * 0.15)
      })
      fillShape(g, ink('#4d6c62', 'print'), () => {
        for (let x = -9.0; x <= 9.0; x += 0.75 + r() * 0.4) ellPath(g, x - 0.15, heightAt(line, x) + 0.05, 0.25, 0.14)
      })
    },
    { w: 19, h: 6.0, name: 'broadleaf forest', bleed: true, res: 48, layered: false },
  )

  const tung = cutPiece(
    (g, ink) => {
      const r = rng(202)
      fillShape(g, ink('#6b5a4c'), () => {
        polyPath(g, [[-6.3, 0], [-5.6, 0], [-5.75, 4.6], [-6.15, 4.6]])
        polyPath(g, [[-5.85, 3.2], [-4.4, 4.8], [-4.6, 4.95], [-5.9, 3.7]])
        polyPath(g, [[6.1, 0], [6.8, 0], [6.6, 4.2], [6.25, 4.2]])
        polyPath(g, [[6.4, 2.9], [5.1, 4.4], [5.3, 4.55], [6.45, 3.4]])
      })
      fillShape(g, ink('#3f6449'), () => {
        crownPath(g, r, -5.8, 5.8, 5.6, 3.6, 8)
        crownPath(g, r, 6.4, 5.4, 5.0, 3.3, 7)
        // the bank between the trees, shrubs along it
        footPath(g, -9.0, 9.2, 0.3)
        for (let x = -3.4; x <= 3.6; x += 0.9 + r() * 0.3) ellPath(g, x, 0.35, 0.55 + r() * 0.2, 0.42 + r() * 0.2)
      })
      fillShape(g, ink('#557a5a', 'print'), () => {
        for (let i = 0; i < 16; i += 1) ellPath(g, -5.8 + (r() - 0.5) * 4.6, 5.8 + (r() - 0.3) * 2.6, 0.32, 0.18)
        for (let i = 0; i < 14; i += 1) ellPath(g, 6.4 + (r() - 0.5) * 4.0, 5.4 + (r() - 0.3) * 2.4, 0.3, 0.17)
      })
      blossoms(g, r, -5.8, 6.1, 5.4, 3.4, 70, ink('#f6ecd6', 'print'), ink('#c8706a', 'print'))
      blossoms(g, r, 6.4, 5.7, 4.8, 3.1, 60, ink('#f6ecd6', 'print'), ink('#c8706a', 'print'))
    },
    { w: 19, h: 7.9, name: 'tung trees', bleed: true },
  )

  const creekStones = cutPiece(
    (g, ink) => {
      const r = rng(203)
      let stones: Array<[number, number, number, number]> = []
      fillShape(g, ink('#7b858c'), () => {
        footPath(g, -9.2, 9.2, 0.14)
        stones = [...stoneRowPath(g, r, -9.2, -2.2, 0.95), ...stoneRowPath(g, r, 2.2, 9.2, 0.85)]
      })
      fillShape(g, ink('#98a1a8', 'print'), () => {
        for (const [x, y, rx, ry] of stones) ellPath(g, x - rx * 0.25, y + ry * 0.35, rx * 0.45, ry * 0.25)
      })
      fillShape(g, ink('#5d8a5a'), () => {
        for (const x of [-7.6, -4.6, -2.8, 3.0, 5.4, 8.2]) tuftPath(g, r, x, 1.0 + r() * 0.4, 7, 0.9)
      })
    },
    { w: 19, h: 1.8, name: 'creek stones', bleed: true },
  )

  const reeds = (seed: number) =>
    cutPiece(
      (g, ink) => {
        const r = rng(seed)
        fillShape(g, ink('#6f8a52'), () => {
          footPath(g, -1.1, 1.1, 0.14)
          tuftPath(g, r, 0, 1.3, 9, 1.0)
        })
        // cattail heads on two stems
        fillShape(g, ink('#7a5236'), () => {
          rectPath(g, -0.32, 0, 0.04, 1.2)
          ellPath(g, -0.3, 1.25, 0.06, 0.16)
          rectPath(g, 0.38, 0, 0.04, 1.05)
          ellPath(g, 0.4, 1.1, 0.06, 0.15)
        })
      },
      { w: 2.6, h: 1.45, name: 'reeds' },
    )

  // the creek: from the far left past the frog's stone, bending down to the reader's right corner
  const creek = pathLine([[-10.5, 8.1], [-5.0, 7.7], [-1.0, 7.5], [3.2, 6.9], [6.0, 5.0], [7.6, 2.6], [8.8, -0.8]], { step: 0.3 })

  return {
    id: 'firefly-creek',
    sky: (P) => {
      wash(P, '#55699a', '#222f58', [[0.4, '#38497c']])
      P.draw((g) => {
        const r = rng(204)
        halo(g, MOON.x, MOON.height - MOON.r - 0.5, MOON.r)
        stars(g, r, 150, { x0: -9.5, y0: 4.0, x1: 9.5, y1: 11.5 })
      })
    },
    ground: (P) => {
      wash(P, '#4a664c', '#3a554c')
      P.draw((g) => {
        const r = rng(205)
        mottle(g, r, { x0: -9.5, y0: 0, x1: 9.5, y1: 11.5 }, ['#5a7a52', '#3f5c4a'], 34, [0.5, 1.5], 0.35)
        // the creek bed: a pebbly margin, then the water
        const band = (half: (t: number) => number) => {
          const left: Pt[] = []
          const right: Pt[] = []
          creek.pts.forEach(([x, y], i) => {
            const [nx, ny] = creek.pts[Math.min(i + 1, creek.pts.length - 1)]
            const [px, py] = creek.pts[Math.max(i - 1, 0)]
            const dx = nx - px
            const dy = ny - py
            const L = Math.hypot(dx, dy) || 1
            const w = half(i / (creek.pts.length - 1))
            left.push([x - (dy / L) * w, y + (dx / L) * w])
            right.push([x + (dy / L) * w, y - (dx / L) * w])
          })
          g.beginPath()
          polyPath(g, [...left, ...right.reverse()])
          g.fill()
        }
        g.fillStyle = '#7c8478'
        band((t) => 1.05 + t * 0.7)
        g.fillStyle = '#3d6276'
        band((t) => 0.8 + t * 0.6)
        // ripples and the moon's reflection
        g.fillStyle = 'rgba(169,192,216,0.45)'
        for (let i = 2; i < creek.pts.length - 2; i += 2) {
          const [x, y] = creek.pts[i]
          g.beginPath()
          ellPath(g, x + (r() - 0.5) * 0.8, y + (r() - 0.5) * 0.6, 0.3 + r() * 0.2, 0.035)
          g.fill()
        }
        g.fillStyle = 'rgba(243,234,210,0.55)'
        for (let i = 0; i < 6; i += 1) {
          g.beginPath()
          ellPath(g, 4.6 + i * 0.12 + (r() - 0.5) * 0.3, 6.1 - i * 0.28, 0.32 - i * 0.03, 0.04)
          g.fill()
        }
        // pebbles on the banks
        for (let i = 0; i < 70; i += 1) {
          const p = creek.pts[Math.floor(r() * creek.pts.length)]
          const s = 0.06 + r() * 0.12
          g.fillStyle = r() < 0.5 ? '#9aa3a0' : '#7d8682'
          g.beginPath()
          ellPath(g, p[0] + (r() - 0.5) * 3.6, p[1] + (r() - 0.5) * 2.6, s, s * 0.7)
          g.fill()
        }
        // fallen tung blossoms on the grass
        g.fillStyle = 'rgba(246,236,214,0.8)'
        for (let i = 0; i < 60; i += 1) {
          g.beginPath()
          ellPath(g, -9.2 + r() * 18.4, 3 + r() * 8.2, 0.07, 0.07)
          g.fill()
        }
      })
    },
    layers: {
      forest: [{ object: cardOf(kit, forest, { res: 0.7 }) }, { object: cardOf(kit, moonOnStalk(MOON.height, MOON.r), { glowColor: '#f3ead2', glow: 1.6 }), x: MOON.x, dz: -0.06 }],
      'tung-tree': [{ object: cardOf(kit, tung) }],
      creek: [{ object: cardOf(kit, creekStones) }],
      reeds: [
        { object: cardOf(kit, reeds(206)), x: -7.4 },
        { object: cardOf(kit, reeds(207)), x: 7.6 },
      ],
    },
    animal: treeFrog(kit),
    life: together(
      fireflies(24, { x: [-8.5, 8.5], y: [0.8, 5.0], z: [1.2, 9.6] }),
      fallingBlossoms(16, { x: [-8.4, 8.6], y: [4.5, 7.5], z: [1.0, 2.6] }),
    ),
  }
}
