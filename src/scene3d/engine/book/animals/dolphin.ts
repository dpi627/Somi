import { draw2 as D2, fillLimb, type Ctx, type Ink } from '../../../../vendor/papercraft/paperkit-2d.js'
import type { Kit } from '../../types'
import { cutPiece } from '../scenes/cut'
import type { AnimalModel } from '../scenes/kit'
import { sleeper } from './sleeper'

const PINK = '#e6a9a0'
const BELLY = '#f4d3ca'
const SPOT = '#8f8a95'
const SEA = '#4d6a8a'
const SEA_LIGHT = '#6a88ac'
const FOAM = '#f6ecd6'

const X = (x: number) => x - 0.1
const SIZE = { w: 6.8, h: 4.32 } as const

/** The leap, wave and all, as one drawing (feet of the wave on y = 0). */
const drawDolphin = (g: Ctx, ink: Ink) => {
  // the wave that carries the leap: a rolling swell under the flukes, reaching them and no higher
  g.fillStyle = ink(SEA)
  D2.rect(g, X(-3.0), 0, 3.4, 0.28, 0.12)
  D2.ell(g, X(-1.85), 0.42, 1.0, 0.46)
  D2.ell(g, X(-0.75), 0.26, 0.75, 0.3)
  D2.ell(g, X(-2.7), 0.28, 0.5, 0.28)
  g.fillStyle = ink(SEA_LIGHT, 'print')
  for (let i = 0; i < 5; i += 1) D2.ell(g, X(-2.6 + i * 0.6), 0.2 + (i % 2) * 0.12, 0.28, 0.035)
  // the flukes: two broad lobes forking off the tail stock, half in the crest
  g.fillStyle = ink(PINK)
  D2.ell(g, X(-2.08), 1.3, 0.46, 0.15, 0.62)
  D2.ell(g, X(-2.08), 0.72, 0.46, 0.15, -0.62)
  D2.ell(g, X(-1.78), 1.0, 0.2, 0.2)
  // the arched body, tail to head
  fillLimb(g, X(-1.75), 1.0, X(-1.25), 2.45, X(-0.3), 3.05, 0.3, 1.06)
  fillLimb(g, X(-0.3), 3.05, X(0.55), 3.64, X(1.45), 3.05, 1.06, 0.82)
  // the dorsal fin on its hump, the pectoral fin
  D2.poly(g, [
    [X(-0.52), 3.42],
    [X(-0.16), 4.24],
    [X(0.04), 4.2],
    [X(0.3), 3.52],
  ])
  D2.poly(g, [
    [X(0.45), 3.0],
    [X(0.22), 2.02],
    [X(0.44), 1.98],
    [X(1.05), 2.85],
  ])
  // the melon and the long beak
  D2.ell(g, X(1.45), 3.05, 0.6, 0.48, -0.2)
  D2.ell(g, X(2.1), 2.8, 0.5, 0.11, -0.38)
  // the pale belly, the freckles, mouth, eye
  g.fillStyle = ink(BELLY, 'print')
  D2.ell(g, X(0.55), 2.82, 0.95, 0.24, -0.12)
  D2.ell(g, X(-0.85), 2.05, 0.5, 0.16, 1.05)
  g.fillStyle = ink(SPOT, 'print')
  for (const [x, y, r] of [[-0.9, 2.6, 0.06], [-0.4, 3.3, 0.05], [0.1, 3.42, 0.07], [0.6, 3.38, 0.05], [-1.3, 1.9, 0.05], [0.95, 3.25, 0.04], [-0.65, 2.95, 0.04], [-1.5, 1.45, 0.04]]) D2.ell(g, X(x), y, r, r * 0.8)
  g.fillStyle = ink('#9c6a66', 'print')
  D2.ell(g, X(2.05), 2.74, 0.42, 0.018, -0.36)
  g.fillStyle = ink('#2b1d17', 'print')
  D2.ell(g, X(1.6), 3.08, 0.07, 0.075)
  g.fillStyle = ink('#d99a92', 'print')
  D2.ell(g, X(1.52), 2.9, 0.12, 0.06)
  // foam on the crest and the drops thrown off the flukes
  g.fillStyle = ink(FOAM)
  for (const [x, y] of [[-2.75, 0.5], [-2.3, 0.74], [-1.9, 0.85], [-1.45, 0.8], [-1.05, 0.58], [-0.6, 0.5]]) D2.ell(g, X(x), y, 0.2, 0.1)
  g.fillStyle = ink(FOAM, 'print')
  for (const [x, y] of [[-2.55, 1.0], [-2.75, 0.8], [-0.7, 0.75], [-2.1, 1.65]]) D2.ell(g, X(x), y, 0.05, 0.05)
}

/**
 * Share of the dolphin's body clear of the sea, measured on the drawing itself: body pixels the wave (and its foam)
 * covers count as in the water. The spec asks for at least 80 %. Needs a 2D canvas (the browser, not jsdom).
 */
export function dolphinAboveWater(res = 60): number {
  const pad = 2
  const W = Math.ceil(SIZE.w * res) + pad * 2
  const H = Math.ceil(SIZE.h * res) + pad * 2
  const water = (color: string) => color === SEA || color === SEA_LIGHT || color === FOAM
  const mask = (keep: (color: string) => boolean) => {
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const g = canvas.getContext('2d', { willReadFrequently: true })!
    g.setTransform(res, 0, 0, -res, pad + (SIZE.w / 2) * res, H - pad)
    drawDolphin(g, (color, how) => (how === 'print' || !keep(color) ? 'rgba(0,0,0,0)' : '#000'))
    return g.getImageData(0, 0, W, H).data
  }
  const body = mask((color) => !water(color))
  const sea = mask(water)
  let total = 0
  let wet = 0
  for (let i = 3; i < body.length; i += 4) {
    if (body[i] < 128) continue
    total += 1
    if (sea[i] >= 128) wet += 1
  }
  return total ? 1 - wet / total : 0
}

/**
 * 中華白海豚, caught at the top of a leap: the whole arched body clear of the sea (only the flukes dip into the wave
 * that holds it up), the long beak, the rounded melon, the dorsal fin on its hump, a pectoral fin, the flat flukes;
 * pink, freckled grey.
 */
export function pinkDolphin(kit: Kit): AnimalModel {
  const body = cutPiece(drawDolphin, { ...SIZE, name: 'dolphin' })

  return sleeper(kit, {
    body,
    depth: 0,
    eyes: [{ x: X(1.6), y: 3.08, r: 0.11 }],
    lid: PINK,
    lash: '#8f5d58',
    breath: 0.015,
  })
}
