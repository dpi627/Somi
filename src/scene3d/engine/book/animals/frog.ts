import { drawnPiece, draw2 as D2, fillLeaf, type Ctx } from '../../../../vendor/papercraft/paperkit-2d.js'
import type { Kit } from '../../types'
import { cutPiece } from '../scenes/cut'
import type { AnimalModel } from '../scenes/kit'
import { sleeper } from './sleeper'

const GREEN = '#5f9a4a'
const GREEN_DARK = '#3f7436'
const BELLY = '#e8dca0'
const THIGH = '#e0803a'
const PAD = '#a9cc72'
const STONE = '#7d8790'

/** Three round toe pads fanned under a front foot. */
const toes = (g: Ctx, x: number, y: number) => {
  for (let k = -1; k <= 1; k += 1) D2.ell(g, x + k * 0.17, y + (k === 0 ? -0.04 : 0), 0.085, 0.085)
}

/**
 * 莫氏樹蛙, sitting up on a creek stone: eyes bulging on top of the head, the big round toe pads, the hind legs folded
 * so the orange of the thighs shows. Its taro-leaf umbrella stands behind and above it, never over the body.
 */
export function treeFrog(kit: Kit): AnimalModel {
  const body = cutPiece(
    (g, ink) => {
      // the creek stone it sits on
      g.fillStyle = ink(STONE)
      D2.ell(g, 0, 0.42, 1.62, 0.5)
      D2.rect(g, -1.5, 0, 3.0, 0.45, 0.2)
      g.fillStyle = ink('#9aa3aa', 'print')
      D2.ell(g, -0.6, 0.66, 0.5, 0.1, 0.1)
      D2.ell(g, 0.75, 0.6, 0.35, 0.08, -0.1)
      // hind legs folded at the sides, the orange thigh peeking from the fold
      g.fillStyle = ink(THIGH)
      D2.ell(g, -0.98, 1.1, 0.42, 0.2, 0.35)
      D2.ell(g, 0.98, 1.1, 0.42, 0.2, -0.35)
      g.fillStyle = ink(GREEN)
      D2.ell(g, -1.0, 1.22, 0.56, 0.34, 0.45)
      D2.ell(g, 1.0, 1.22, 0.56, 0.34, -0.45)
      // hind feet on the stone, toes spread
      D2.ell(g, -1.36, 0.94, 0.34, 0.12, -0.1)
      D2.ell(g, 1.36, 0.94, 0.34, 0.12, 0.1)
      // body, belly, head
      D2.ell(g, 0, 1.62, 1.02, 0.78)
      g.fillStyle = ink(BELLY)
      D2.ell(g, 0.04, 1.42, 0.62, 0.5)
      g.fillStyle = ink(GREEN)
      D2.ell(g, 0, 2.3, 0.98, 0.56)
      // the eyes' domes on top of the head
      D2.ell(g, -0.52, 2.74, 0.34, 0.33)
      D2.ell(g, 0.52, 2.74, 0.34, 0.33)
      // front legs and their pads
      D2.ell(g, -0.48, 1.12, 0.17, 0.36, -0.15)
      D2.ell(g, 0.5, 1.12, 0.17, 0.36, 0.15)
      g.fillStyle = ink(PAD)
      toes(g, -0.5, 0.82)
      toes(g, 0.52, 0.82)
      for (const [x, d] of [[-1.62, 1], [1.62, -1]] as const) for (let k = 0; k < 3; k += 1) D2.ell(g, x + d * k * 0.17, 0.92 + (k === 1 ? 0.06 : 0), 0.08, 0.08)
      // golden eyes with a level pupil, a smile, a blush
      g.fillStyle = ink('#d9a441', 'print')
      D2.ell(g, -0.52, 2.76, 0.23, 0.22)
      D2.ell(g, 0.52, 2.76, 0.23, 0.22)
      g.fillStyle = ink('#2b1d17', 'print')
      D2.ell(g, -0.52, 2.76, 0.15, 0.07)
      D2.ell(g, 0.52, 2.76, 0.15, 0.07)
      g.fillStyle = ink(GREEN_DARK, 'print')
      g.beginPath()
      g.ellipse(0, 2.3, 0.6, 0.22, 0, Math.PI * 1.08, Math.PI * 1.92)
      g.ellipse(0, 2.3, 0.6, 0.17, 0, Math.PI * 1.92, Math.PI * 1.08, true)
      g.fill()
      g.fillStyle = ink('#e39a84', 'print')
      D2.ell(g, -0.66, 2.18, 0.14, 0.07)
      D2.ell(g, 0.66, 2.18, 0.14, 0.07)
      // spots down the back
      g.fillStyle = ink(GREEN_DARK, 'print')
      for (const [x, y] of [[-0.62, 1.86], [0.7, 1.8], [-0.2, 2.02], [0.36, 2.06]]) D2.ell(g, x, y, 0.06, 0.05)
    },
    { w: 3.6, h: 3.15, name: 'frog' },
  )

  // the taro leaf held up as an umbrella: behind the frog, off to its left and clear above its eyes, so the
  // silhouette keeps both eye domes (and still folds flat inside the page)
  const L = (x: number) => 0.1 + (x - 0.1) * 0.78
  const T = (y: number) => 3.38 + (y - 2.7) * 0.68
  const taro = drawnPiece(
    (g, ink) => {
      g.fillStyle = ink('#6f8f4a')
      D2.poly(g, [
        [-0.06, 0],
        [0.06, 0],
        [0.2, T(3.1)],
        [0.06, T(3.1)],
      ])
      g.fillStyle = ink('#4f8a3e')
      g.beginPath()
      g.moveTo(L(0.1), T(2.9))
      g.bezierCurveTo(L(-1.7), T(2.7), L(-1.6), T(4.4), L(-0.5), T(4.45))
      g.bezierCurveTo(L(-0.1), T(4.48), L(0.05), T(4.2), L(0.12), T(4.05))
      g.bezierCurveTo(L(0.2), T(4.2), L(0.4), T(4.5), L(0.8), T(4.45))
      g.bezierCurveTo(L(1.9), T(4.35), L(1.8), T(2.7), L(0.1), T(2.9))
      g.fill()
      // veins fanning from the stalk (thin fills: every mark is a fill, never a stroke)
      g.fillStyle = ink('#9cc46a', 'print')
      for (const a of [0.35, 0.95, 1.57, 2.19, 2.79]) D2.ell(g, 0.12 + Math.cos(a) * 0.47, T(3.25) + Math.sin(a) * 0.34, 0.48, 0.018, Math.atan2(Math.sin(a) * 0.34, Math.cos(a) * 0.47))
      g.fillStyle = ink('#3f7436', 'print')
      fillLeaf(g, 0.12, T(3.15), 0.3, Math.PI / 2, 0.2)
    },
    { w: 3.2, h: 4.7, name: 'taro leaf' },
  )

  return sleeper(kit, {
    body,
    depth: 0.68,
    eyes: [
      { x: -0.52, y: 2.76, r: 0.27 },
      { x: 0.52, y: 2.76, r: 0.27 },
    ],
    lid: GREEN,
    lash: GREEN_DARK,
    props: [{ piece: taro, x: -1.25, z: -0.42 }],
    breath: 0.03,
  })
}
