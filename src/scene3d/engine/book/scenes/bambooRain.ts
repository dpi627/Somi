import { rng } from '../../../../vendor/papercraft/paperkit-2d.js'
import type { Kit } from '../../types'
import { blueMagpie } from '../animals/magpie'
import {
  bambooLeavesPath,
  culmPath,
  ellPath,
  fillShape,
  footPath,
  leafPath,
  mottle,
  polyPath,
  pool,
  rectPath,
  stars,
  wash,
  withGlow,
} from './art'
import { cutPiece } from './cut'
import { cardOf, type SceneSpec } from './kit'
import { rain } from './life'

/** The eave of the 夥房: its lower edge runs from (x0, y0) up to (x1, y1). */
const EAVE = { x0: -2.6, y0: 4.15, x1: -9.4, y1: 4.75 }
const eaveY = (x: number) => EAVE.y0 + ((x - EAVE.x0) / (EAVE.x1 - EAVE.x0)) * (EAVE.y1 - EAVE.y0)
const WINDOW = { x: -6.6, y: 1.5, w: 1.5, h: 1.2 }

/** 竹林夜雨: a misty grove behind a Meinong Hakka house, its window lit, rain on the bamboo and dripping off the eave. */
export function bambooRain(kit: Kit): SceneSpec {
  const grove = cutPiece(
    (g, ink) => {
      const r = rng(401)
      const culms: Array<[number, number, number]> = []
      for (let x = -8.5; x <= 8.5; x += 0.7 + r() * 0.6) culms.push([x, 6.4 + r() * 2.2, (r() - 0.5) * 0.05])
      fillShape(g, ink('#56766a'), () => {
        footPath(g, -9.3, 9.3, 0.3)
        for (const [x, h, lean] of culms) culmPath(g, x, h, 0.2, lean)
      })
      fillShape(g, ink('#4c6c60'), () => {
        for (const [x, h, lean] of culms) bambooLeavesPath(g, r, x, h, lean)
      })
      fillShape(g, ink('#6f8f80', 'print'), () => {
        for (const [x, h, lean] of culms) for (let y = 0.9; y < h - 0.4; y += 0.9) rectPath(g, x - 0.12 + lean * y, y, 0.24, 0.05)
      })
    },
    { w: 19, h: 9.9, name: 'far grove', bleed: true, res: 48, layered: false },
  )

  const house = withGlow(
    cutPiece(
      (g, ink) => {
        const r = rng(402)
        // the whitewashed wall and its lit lattice window
        fillShape(g, ink('#d6cab0'), () => polyPath(g, [[-9.4, 0], [-2.9, 0], [-2.9, eaveY(-2.9)], [-9.4, eaveY(-9.4)]]))
        fillShape(g, ink('#8a7a62', 'print'), () => rectPath(g, -9.4, 0, 6.5, 0.45))
        fillShape(g, ink('#f2c46a'), () => rectPath(g, WINDOW.x - WINDOW.w / 2, WINDOW.y, WINDOW.w, WINDOW.h))
        fillShape(g, ink('#6b4a32', 'print'), () => {
          for (let k = 0; k <= 4; k += 1) rectPath(g, WINDOW.x - WINDOW.w / 2 + (k * WINDOW.w) / 4 - 0.03, WINDOW.y, 0.06, WINDOW.h)
          for (let k = 0; k <= 3; k += 1) rectPath(g, WINDOW.x - WINDOW.w / 2, WINDOW.y + (k * WINDOW.h) / 3 - 0.03, WINDOW.w, 0.06)
        })
        // the wooden door, ajar
        fillShape(g, ink('#7a5236'), () => rectPath(g, -4.4, 0, 1.0, 2.3))
        // the dark tiled roof, its tile rows printed
        fillShape(g, ink('#4a4b55'), () => polyPath(g, [[EAVE.x0 - 0.2, EAVE.y0 - 0.1], [EAVE.x1, EAVE.y1 - 0.1], [EAVE.x1, EAVE.y1 + 1.3], [EAVE.x0 + 0.6, EAVE.y0 + 0.55]]))
        fillShape(g, ink('#6a6c78', 'print'), () => {
          for (let x = EAVE.x0 - 0.1; x > EAVE.x1; x -= 0.32) rectPath(g, x - 0.05, eaveY(x) - 0.05, 0.1, 0.5 + (x - EAVE.x0) * -0.08)
        })
        // bamboo by the house, on the same fold
        const culms: Array<[number, number, number]> = [[2.4, 7.4, 0.02], [3.6, 8.0, -0.01], [4.9, 7.0, 0.03], [6.3, 7.8, 0.0], [7.6, 6.8, -0.03], [8.8, 7.5, 0.01]]
        fillShape(g, ink('#7d9a5e'), () => {
          footPath(g, -9.4, 9.3, 0.25)
          for (const [x, h, lean] of culms) culmPath(g, x, h, 0.3, lean)
        })
        fillShape(g, ink('#5e7a48', 'print'), () => {
          for (const [x, h, lean] of culms) for (let y = 0.8; y < h - 0.3; y += 0.85) rectPath(g, x - 0.17 + lean * y, y, 0.34, 0.06)
        })
        fillShape(g, ink('#5f8a4c'), () => {
          for (const [x, h, lean] of culms) bambooLeavesPath(g, r, x, h, lean)
        })
      },
      { w: 19, h: 8.3, name: 'eave and bamboo', bleed: true },
    ),
    (g) => rectPath(g, WINDOW.x - WINDOW.w / 2, WINDOW.y, WINDOW.w, WINDOW.h),
  )

  const leaves = (seed: number) =>
    cutPiece(
      (g, ink) => {
        const r = rng(seed)
        fillShape(g, ink('#6f9a52'), () => {
          footPath(g, -1.2, 1.2, 0.14)
          // a bamboo shoot's young leaves fanning up
          for (let k = 0; k < 7; k += 1) leafPath(g, (k - 3) * 0.12, 0.08, 0.9 + r() * 0.4, Math.PI / 2 + (k - 3) * 0.32, 0.26)
        })
        fillShape(g, ink('#8a6a3e'), () => polyPath(g, [[-0.22, 0], [0.22, 0], [0.04, 0.7], [-0.04, 0.7]]))
      },
      { w: 2.7, h: 1.4, name: 'bamboo shoot' },
    )

  return {
    id: 'bamboo-rain',
    sky: (P) => {
      wash(P, '#50607e', '#262f48', [[0.45, '#3a4664']])
      P.draw((g) => {
        const r = rng(403)
        // low rain clouds, a few stars through a gap
        stars(g, r, 14, { x0: 2, y0: 8.4, x1: 8.5, y1: 10.8 })
        for (let i = 0; i < 14; i += 1) pool(g, -9 + r() * 18, 6 + r() * 5, 2.4 + r() * 2, 0.9 + r() * 0.5, '#6a7690', 0.3)
        g.fillStyle = 'rgba(184,203,224,0.25)'
        for (let i = 0; i < 220; i += 1) {
          g.beginPath()
          ellPath(g, -9.4 + r() * 18.8, r() * 11.4, 0.012, 0.22, 0.06)
          g.fill()
        }
      })
    },
    ground: (P) => {
      wash(P, '#4c5852', '#3c4a46')
      P.draw((g) => {
        const r = rng(404)
        mottle(g, r, { x0: -9.5, y0: 0, x1: 9.5, y1: 11.5 }, ['#56645a', '#3e4c48', '#5a6a5a'], 30, [0.5, 1.4], 0.4)
        // the stone path along the house: wet slabs
        for (let y = 7.4, i = 0; y < 11.3; y += 0.9, i += 1) {
          g.fillStyle = i % 2 ? '#6e7470' : '#7a807a'
          g.beginPath()
          polyPath(g, [[-9.4, y], [-3.0 + (i % 2) * 0.3, y], [-3.0 + (i % 2) * 0.3, y + 0.82], [-9.4, y + 0.82]])
          g.fill()
        }
        // puddles: the lit window's warmth in the nearest, rain rings on all
        for (const [x, y, rx] of [[-6.4, 7.0, 1.5], [1.6, 3.4, 1.1], [-3.0, 1.8, 0.9], [5.6, 6.2, 0.8]] as const) {
          g.fillStyle = 'rgba(92,110,128,0.75)'
          g.beginPath()
          ellPath(g, x, y, rx, rx * 0.55)
          g.fill()
          for (let k = 0; k < 3; k += 1) {
            g.fillStyle = 'rgba(200,214,232,0.35)'
            const cx = x + (r() - 0.5) * rx
            const cy = y + (r() - 0.5) * rx * 0.4
            g.beginPath()
            ellPath(g, cx, cy, 0.22, 0.1)
            ellPath(g, cx, cy, 0.16, 0.06)
            g.fill('evenodd')
          }
        }
        pool(g, -6.4, 7.0, 1.6, 0.9, '#f2c46a', 0.28)
        // fallen bamboo leaves
        for (let i = 0; i < 90; i += 1) {
          g.fillStyle = r() < 0.6 ? 'rgba(170,160,90,0.7)' : 'rgba(110,140,80,0.7)'
          g.beginPath()
          leafPathFlat(g, -9.2 + r() * 18.4, r() * 11.2, 0.3 + r() * 0.2, r() * Math.PI * 2)
          g.fill()
        }
      })
    },
    layers: {
      'far-grove': [{ object: cardOf(kit, grove, { res: 0.7 }) }],
      'eave-bamboo': [{ object: cardOf(kit, house) }],
      leaves: [
        { object: cardOf(kit, leaves(405)), x: -7.4 },
        { object: cardOf(kit, leaves(406)), x: 7.5 },
      ],
    },
    animal: blueMagpie(kit),
    life: rain(
      170,
      { x: [-9.2, 9.2], y: [0, 9.6], z: [0.4, 11] },
      [-3.2, -4.6, -6.0, -7.4, -8.8].map((x) => [x, eaveY(x) - 0.12, 2.35] as const),
    ),
  }
}

function leafPathFlat(g: CanvasRenderingContext2D, x: number, y: number, L: number, a: number) {
  leafPath(g, x, y, L, a, 0.22)
}
