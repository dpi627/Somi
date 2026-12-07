import { drawnPiece, draw2 as D2, fillLeaf, fillLimb } from '../../../../vendor/papercraft/paperkit-2d.js'
import type { Kit } from '../../types'
import { cutPiece } from '../scenes/cut'
import type { AnimalModel } from '../scenes/kit'
import { sleeper } from './sleeper'

const BLUE = '#3f6fb5'
const BLUE_DARK = '#2f5794'
const HEAD = '#232027'
const RED = '#c8392b'
const WHITE = '#f3efe6'
const BAMBOO = '#7d9a5e'

/**
 * 台灣藍鵲 perched on a bamboo branch, leaning forward: the blue body, the black head, the red bill and feet, and the
 * tail hanging down at a slant, more than one and a half times the body, its feathers ending white behind a black
 * band. The bamboo stalk that holds the branch up is the card's foot.
 */
export function blueMagpie(kit: Kit): AnimalModel {
  const X = (x: number) => x - 0.05
  const body = cutPiece(
    (g, ink) => {
      // the bamboo stalk and the branch it puts out
      g.fillStyle = ink(BAMBOO)
      D2.rect(g, X(-0.55), 0, 0.26, 2.9, 0.06)
      D2.rect(g, X(-1.7), 1.97, 4.1, 0.13, 0.06)
      g.fillStyle = ink('#5e7a48', 'print')
      for (const y of [0.9, 1.9]) D2.rect(g, X(-0.57), y, 0.3, 0.05)
      g.fillStyle = ink('#6f8f4a')
      fillLeaf(g, X(-1.65), 2.05, 0.85, Math.PI + 0.45, 0.22)
      fillLeaf(g, X(-1.3), 2.05, 0.75, Math.PI - 0.55, 0.22)
      fillLeaf(g, X(-0.42), 2.85, 0.7, 2.2, 0.22)
      fillLeaf(g, X(2.35), 2.05, 0.6, 0.4, 0.22)
      // the tail hanging from under the body, much longer than the bird: two graduated feathers, each ending in a
      // black band and a white tip
      g.fillStyle = ink(BLUE)
      fillLimb(g, X(0.72), 2.45, X(-0.45), 1.95, X(-1.95), 1.05, 0.38, 0.27)
      g.fillStyle = ink(HEAD)
      D2.ell(g, X(-1.78), 1.13, 0.2, 0.15, 0.55)
      g.fillStyle = ink(WHITE)
      D2.ell(g, X(-2.08), 0.96, 0.22, 0.15, 0.55)
      g.fillStyle = ink(BLUE)
      fillLimb(g, X(0.78), 2.4, X(-0.05), 1.55, X(-1.35), 0.55, 0.42, 0.3)
      g.fillStyle = ink(HEAD)
      D2.ell(g, X(-1.18), 0.68, 0.22, 0.16, 0.7)
      g.fillStyle = ink(WHITE)
      D2.ell(g, X(-1.46), 0.44, 0.24, 0.17, 0.7)
      // red feet gripping the branch
      g.fillStyle = ink(RED)
      D2.rect(g, X(0.86), 2.0, 0.08, 0.38)
      D2.rect(g, X(1.12), 2.0, 0.08, 0.38)
      // the body leaning forward, its folded wing, the black head and neck
      g.fillStyle = ink(BLUE)
      D2.ell(g, X(1.02), 2.88, 0.56, 0.8, -0.38)
      g.fillStyle = ink(BLUE_DARK)
      D2.ell(g, X(0.84), 2.86, 0.4, 0.64, -0.38)
      g.fillStyle = ink(WHITE, 'print')
      for (let i = 0; i < 4; i += 1) D2.ell(g, X(0.62 + i * 0.07), 2.48 + i * 0.16, 0.07, 0.03, -0.9)
      g.fillStyle = ink(HEAD)
      D2.ell(g, X(1.3), 3.36, 0.34, 0.38, -0.3)
      D2.ell(g, X(1.52), 3.66, 0.37, 0.35)
      // the red bill, the yellow eye
      g.fillStyle = ink(RED)
      D2.poly(g, [
        [X(1.8), 3.74],
        [X(2.36), 3.6],
        [X(1.8), 3.5],
      ])
      g.fillStyle = ink('#e8c34a', 'print')
      D2.ell(g, X(1.62), 3.74, 0.075, 0.075)
      g.fillStyle = ink('#14100f', 'print')
      D2.ell(g, X(1.63), 3.74, 0.035, 0.035)
    },
    { w: 5.9, h: 4.15, name: 'magpie' },
  )

  // 美濃紙傘: an oil-paper umbrella, open, standing on its handle
  const umbrella = drawnPiece(
    (g, ink) => {
      g.fillStyle = ink('#8a5a3a')
      D2.rect(g, -0.05, 0, 0.1, 2.6)
      g.fillStyle = ink('#d9a441')
      g.beginPath()
      g.ellipse(0, 2.2, 1.55, 0.95, 0, 0, Math.PI)
      g.fill()
      for (let i = 0; i < 7; i += 1) D2.ell(g, -1.33 + i * 0.443, 2.2, 0.24, 0.1)
      g.fillStyle = ink('#8a5a3a', 'print')
      for (let i = 1; i < 7; i += 1) {
        const a = (i / 7) * Math.PI
        D2.ell(g, Math.cos(a) * 0.78, 2.2 + Math.sin(a) * 0.47, 0.8, 0.012, a)
      }
      g.fillStyle = ink('#b4524a', 'print')
      D2.ell(g, -0.62, 2.6, 0.2, 0.15)
      D2.ell(g, 0.5, 2.72, 0.16, 0.13)
      g.fillStyle = ink('#4f78b5', 'print')
      D2.ell(g, 0.05, 2.9, 0.14, 0.11)
      g.fillStyle = ink('#8a5a3a')
      D2.ell(g, 0, 3.17, 0.08, 0.1)
    },
    { w: 3.4, h: 3.3, name: 'oil-paper umbrella' },
  )

  return sleeper(kit, {
    body,
    depth: 0,
    eyes: [{ x: X(1.62), y: 3.74, r: 0.11 }],
    lid: HEAD,
    lash: '#7d8fb8',
    props: [{ piece: umbrella, x: 3.3, z: -0.45 }],
    breath: 0.02,
  })
}
