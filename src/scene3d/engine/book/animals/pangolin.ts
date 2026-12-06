import { drawnPiece, draw2 as D2, fillLimb, type Ctx } from '../../../../vendor/papercraft/paperkit-2d.js'
import type { Kit } from '../../types'
import type { AnimalModel } from '../scenes/kit'
import { sleeper } from './sleeper'

const UNDER = '#8f5e3c'
const SCALES = ['#a8744a', '#b07c50', '#a06c44'] as const
const SKIN = '#d9b9a2'

/** One overlapping scale: a rounded shield pointing down. */
const scale = (g: Ctx, x: number, y: number, s: number) => {
  D2.poly(g, [
    [x - 0.27 * s, y + 0.06 * s],
    [x - 0.2 * s, y + 0.2 * s],
    [x, y + 0.26 * s],
    [x + 0.2 * s, y + 0.2 * s],
    [x + 0.27 * s, y + 0.06 * s],
    [x + 0.12 * s, y - 0.16 * s],
    [x, y - 0.24 * s],
    [x - 0.12 * s, y - 0.16 * s],
  ])
}

/**
 * 穿山甲, curled loosely asleep: rows of overlapping scales (each its own cut layer, row over row), the tail wrapped
 * round the front with its tip showing, and the head tucked in but whole, its pointed snout out.
 */
export function pangolin(kit: Kit): AnimalModel {
  const k = 1.15
  const u = (v: number) => v * k
  const X = (x: number) => u(x - 0.29)
  const body = drawnPiece(
    (g, ink) => {
      // the body under the scales, smaller than the scale rows so the outer scales serrate the outline
      g.fillStyle = ink(UNDER)
      D2.ell(g, X(0), u(1.5), u(1.34), u(1.2))
      // the tail's tip curling out at the lower left, scaled too
      g.fillStyle = ink(SCALES[1])
      fillLimb(g, X(-1.0), u(0.55), X(-1.65), u(0.3), X(-1.9), u(0.62), u(0.42), u(0.12))
      // scale rows, top row first so each lower row overlaps the one above
      let n = 0
      for (let row = 0; row < 8; row += 1) {
        const y = 2.78 - row * 0.34
        for (let x = -1.7 + (row % 2) * 0.21; x <= 1.7; x += 0.42) {
          if ((x / 1.38) ** 2 + ((y - 1.5) / 1.24) ** 2 > 1) continue
          g.fillStyle = ink(SCALES[n++ % SCALES.length])
          scale(g, X(x), u(y), k)
        }
      }
      // the tail wrapped round the front, scaled too, its tip showing
      g.fillStyle = ink(SCALES[0])
      fillLimb(g, X(-1.25), u(0.95), X(-0.95), u(0.06), X(0.55), u(0.22), u(0.8), u(0.3))
      D2.ell(g, X(0.7), u(0.22), u(0.2), u(0.13))
      g.fillStyle = ink('#d9a877', 'print')
      for (const [x, y] of [[-1.05, 0.62], [-0.72, 0.34], [-0.32, 0.22], [0.08, 0.2], [0.42, 0.22]]) D2.ell(g, X(x), u(y), u(0.12), u(0.04))
      // the tucked head and its long snout, a small ear, the front claws
      g.fillStyle = ink(SKIN)
      D2.ell(g, X(1.0), u(0.14), u(0.22), u(0.11))
      D2.ell(g, X(1.42), u(0.72), u(0.56), u(0.42), -0.35)
      D2.poly(g, [
        [X(1.75), u(0.66)],
        [X(2.2), u(0.36)],
        [X(2.18), u(0.28)],
        [X(1.7), u(0.47)],
      ])
      g.fillStyle = ink('#b9927a', 'print')
      D2.ell(g, X(1.16), u(1.0), u(0.1), u(0.08))
      for (let i = 0; i < 3; i += 1) D2.ell(g, X(0.9 + i * 0.09), u(0.07), u(0.025), u(0.05))
      g.fillStyle = ink('#c98a80', 'print')
      D2.ell(g, X(2.16), u(0.32), u(0.05), u(0.04))
      g.fillStyle = ink('#2b1d17', 'print')
      D2.ell(g, X(1.52), u(0.84), u(0.06), u(0.07))
      g.fillStyle = ink('#e3a092', 'print')
      D2.ell(g, X(1.62), u(0.62), u(0.1), u(0.05))
    },
    { w: u(4.6), h: u(3.0), name: 'pangolin' },
  )

  return sleeper(kit, {
    body,
    depth: 0.7,
    eyes: [{ x: X(1.52), y: u(0.84), r: u(0.09) }],
    lid: SKIN,
    lash: '#8a6450',
    breath: 0.03,
  })
}
