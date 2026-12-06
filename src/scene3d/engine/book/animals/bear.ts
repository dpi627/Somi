import { drawnPiece, draw2 as D2 } from '../../../../vendor/papercraft/paperkit-2d.js'
import type { Kit } from '../../types'
import type { AnimalModel } from '../scenes/kit'
import { sleeper } from './sleeper'

const COAT = '#2f2a2c'
const CREAM = '#efe2c4'
const MUZZLE = '#c9a27a'
const INNER = '#5d4c47'
const NOSE = '#1f1819'
const BLUSH = '#c8706a'

/**
 * 台灣黑熊, sitting back against the red cypress, turned a little toward the reader: round ears, the black coat, the
 * cream V across the chest left whole (the blanket tucks in below it), a pale brown muzzle.
 */
export function blackBear(kit: Kit): AnimalModel {
  const s = 1.05
  const u = (v: number) => v * s
  const body = drawnPiece(
    (g, ink) => {
      g.fillStyle = ink(COAT)
      D2.ell(g, u(-0.56), u(3.6), u(0.34), u(0.34))
      D2.ell(g, u(0.8), u(3.6), u(0.34), u(0.34))
      // body and arms hanging at its sides
      D2.ell(g, 0, u(1.42), u(1.26), u(1.3))
      D2.ell(g, u(-1.02), u(1.5), u(0.36), u(0.78), 0.18)
      D2.ell(g, u(1.06), u(1.5), u(0.36), u(0.78), -0.18)
      // hind feet, soles toward the reader
      D2.ell(g, u(-0.78), u(0.3), u(0.52), u(0.31))
      D2.ell(g, u(0.86), u(0.3), u(0.52), u(0.31))
      // the moon crescent on the chest
      g.fillStyle = ink(CREAM)
      D2.poly(g, [
        [u(-0.86), u(2.12)],
        [u(-0.66), u(2.2)],
        [u(0.04), u(1.58)],
        [u(0.78), u(2.22)],
        [u(0.98), u(2.12)],
        [u(0.06), u(1.28)],
      ])
      // head, ears' inner felt, muzzle
      g.fillStyle = ink(COAT)
      D2.ell(g, u(0.1), u(2.94), u(0.88), u(0.8))
      g.fillStyle = ink(INNER, 'print')
      D2.ell(g, u(-0.56), u(3.6), u(0.17), u(0.17))
      D2.ell(g, u(0.8), u(3.6), u(0.17), u(0.17))
      g.fillStyle = ink(MUZZLE)
      D2.ell(g, u(0.32), u(2.66), u(0.44), u(0.32))
      g.fillStyle = ink(NOSE, 'print')
      D2.ell(g, u(0.42), u(2.82), u(0.14), u(0.1))
      g.fillStyle = ink(INNER, 'print')
      D2.ell(g, u(0.3), u(2.5), u(0.12), u(0.035))
      // the soles' pads
      g.fillStyle = ink('#7a6658', 'print')
      for (const x of [-0.78, 0.86]) {
        D2.ell(g, u(x), u(0.26), u(0.22), u(0.15))
        for (const k of [-1, 0, 1]) D2.ell(g, u(x + k * 0.2), u(0.5), u(0.07), u(0.06))
      }
      // eyes (the lids close over them) and a sleepy blush
      g.fillStyle = ink(BLUSH, 'print')
      D2.ell(g, u(-0.42), u(2.74), u(0.16), u(0.08))
      D2.ell(g, u(0.78), u(2.74), u(0.14), u(0.08))
      g.fillStyle = ink('#14100f', 'print')
      D2.ell(g, u(-0.2), u(3.08), u(0.1), u(0.11))
      D2.ell(g, u(0.48), u(3.08), u(0.1), u(0.11))
      g.fillStyle = ink(CREAM, 'print')
      D2.ell(g, u(-0.17), u(3.12), u(0.035), u(0.035))
      D2.ell(g, u(0.51), u(3.12), u(0.035), u(0.035))
    },
    { w: u(3.1), h: u(4.0), name: 'bear' },
  )

  // 客家花布: the Hakka floral quilt, red with peonies
  const quilt = drawnPiece(
    (g, ink) => {
      g.fillStyle = ink('#b4524a')
      D2.rect(g, u(-1.42), 0, u(2.84), u(1.18), u(0.18))
      for (let i = 0; i < 6; i += 1) D2.ell(g, u(-1.2 + i * 0.48), u(1.16), u(0.26), u(0.1))
      g.fillStyle = ink('#4f7a52', 'print')
      for (const [x, y] of [[-0.95, 0.35], [-0.2, 0.8], [0.5, 0.3], [1.05, 0.85], [-0.6, 0.95], [0.2, 0.15]]) {
        D2.ell(g, u(x - 0.16), u(y - 0.04), u(0.13), u(0.06), 0.5)
        D2.ell(g, u(x + 0.17), u(y - 0.03), u(0.12), u(0.06), -0.5)
      }
      for (const [x, y, c] of [[-0.95, 0.42, '#e8a0a0'], [-0.2, 0.86, '#f2c46a'], [0.5, 0.36, '#e8a0a0'], [1.05, 0.9, '#f6ecd6'], [-0.6, 1.0, '#f2c46a'], [0.2, 0.2, '#f6ecd6']] as const) {
        g.fillStyle = ink(c, 'print')
        D2.ell(g, u(x), u(y), u(0.15), u(0.13))
        g.fillStyle = ink('#9c443d', 'print')
        D2.ell(g, u(x), u(y), u(0.05), u(0.05))
      }
    },
    { w: u(3.0), h: u(1.32), name: 'bear quilt' },
  )

  return sleeper(kit, {
    body,
    depth: 0.7,
    eyes: [
      { x: u(-0.2), y: u(3.08), r: u(0.14) },
      { x: u(0.48), y: u(3.08), r: u(0.14) },
    ],
    lid: COAT,
    lash: '#b9a68c',
    blanket: { piece: quilt, x: 0, y: u(0.04) },
    breath: 0.022,
  })
}
