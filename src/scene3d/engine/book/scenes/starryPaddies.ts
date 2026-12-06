import { rng } from '../../../../vendor/papercraft/paperkit-2d.js'
import type { Kit } from '../../types'
import { pangolin } from '../animals/pangolin'
import {
  crownPath,
  ellPath,
  fillShape,
  footPath,
  mottle,
  polyPath,
  pool,
  rectPath,
  ridgePath,
  stars,
  tuftPath,
  wash,
  withGlow,
  type Pt,
} from './art'
import { cutPiece } from './cut'
import { cardOf, type SceneSpec } from './kit'
import { fireflies, skyLanterns, together } from './life'

/** The Milky Way's spine across the sky print: from low left up to high right. */
const galaxy = (t: number): Pt => [-9.5 + t * 19, 3.4 + t * 6.8 + Math.sin(t * 3.2) * 0.6]

/** The farmhouse's lit windows, in the farmstead card's units. */
const WINDOWS: ReadonlyArray<readonly [number, number, number, number]> = [
  [-5.9, 0.9, 0.5, 0.55],
  [-3.7, 0.9, 0.5, 0.55],
  [-8.3, 0.7, 0.36, 0.42],
  [-1.6, 0.7, 0.36, 0.42],
]

/** 稻田星夜: the Milky Way over the Chianan plain, a red-brick sanheyuan under a banyan, paddies holding the stars. */
export function starryPaddies(kit: Kit): SceneSpec {
  const mountains = cutPiece(
    (g, ink) => {
      const r = rng(501)
      fillShape(g, ink('#4d5a7c'), () => ridgePath(g, [[-9.4, 1.6], [-6.6, 2.5], [-4.2, 2.0], [-1.0, 2.9], [2.2, 2.3], [5.0, 3.0], [7.6, 2.2], [9.4, 2.6]], r, 0.1))
      fillShape(g, ink('#435073'), () => ridgePath(g, [[-9.4, 0.9], [-5.0, 1.4], [-1.6, 1.0], [2.4, 1.5], [6.4, 1.0], [9.4, 1.3]], r, 0.06))
    },
    { w: 19, h: 3.3, name: 'far mountains', bleed: true, res: 48, layered: false },
  )

  const windows = (g: CanvasRenderingContext2D) => {
    for (const [x, y, w, h] of WINDOWS) rectPath(g, x - w / 2, y, w, h)
  }
  const farmstead = withGlow(
    cutPiece(
      (g, ink) => {
        const r = rng(502)
        // 三合院: the main hall and its two wings, red brick under dark tile roofs with curled ends
        fillShape(g, ink('#a8553e'), () => {
          rectPath(g, -7.0, 0, 6.4, 1.9)
          rectPath(g, -9.3, 0, 2.0, 1.4)
          rectPath(g, -0.3, 0, 2.0, 1.4)
        })
        fillShape(g, ink('#8c4532', 'print'), () => {
          for (let y = 0.2; y < 1.9; y += 0.22) rectPath(g, -7.0, y, 6.4, 0.025)
          for (let y = 0.2; y < 1.4; y += 0.22) {
            rectPath(g, -9.3, y, 2.0, 0.025)
            rectPath(g, -0.3, y, 2.0, 0.025)
          }
        })
        fillShape(g, ink('#3a3b46'), () => {
          polyPath(g, [[-7.4, 1.85], [-0.2, 1.85], [-0.6, 2.55], [-7.0, 2.55]])
          polyPath(g, [[-7.0, 2.55], [-7.5, 2.75], [-7.2, 2.5]])
          polyPath(g, [[-0.6, 2.55], [-0.1, 2.75], [-0.4, 2.5]])
          polyPath(g, [[-9.5, 1.35], [-7.1, 1.35], [-7.3, 1.85], [-9.3, 1.85]])
          polyPath(g, [[-0.5, 1.35], [1.9, 1.35], [1.7, 1.85], [-0.3, 1.85]])
        })
        fillShape(g, ink('#f2c46a'), () => windows(g))
        fillShape(g, ink('#6b3a26'), () => rectPath(g, -4.15, 0, 0.7, 1.4))
        fillShape(g, ink('#e8dcc4', 'print'), () => rectPath(g, -4.4, 1.5, 1.2, 0.22))
        // the banyan (榕樹): a broad crown on a thick trunk, aerial roots hanging
        fillShape(g, ink('#5e4a3c'), () => {
          polyPath(g, [[4.4, 0], [6.0, 0], [5.6, 2.6], [4.8, 2.6]])
          polyPath(g, [[5.2, 2.2], [3.2, 3.6], [3.4, 3.8], [5.4, 2.6]])
          polyPath(g, [[5.3, 2.2], [7.4, 3.5], [7.2, 3.7], [5.2, 2.6]])
        })
        fillShape(g, ink('#3e5a46'), () => {
          crownPath(g, r, 5.3, 4.5, 7.4, 3.6, 9)
          footPath(g, -9.4, 9.4, 0.2)
        })
        fillShape(g, ink('#4f6e56', 'print'), () => {
          for (let i = 0; i < 18; i += 1) ellPath(g, 5.3 + (r() - 0.5) * 6.4, 4.6 + (r() - 0.3) * 2.8, 0.42, 0.22)
        })
        fillShape(g, ink('#5e4a3c', 'print'), () => {
          for (let x = 2.6; x < 8.2; x += 0.35 + r() * 0.3) rectPath(g, x, 1.2 + r() * 0.8, 0.03, 1.6 + r() * 0.6)
        })
      },
      { w: 19, h: 6.6, name: 'farmstead', bleed: true },
    ),
    windows,
  )

  const embankment = cutPiece(
    (g, ink) => {
      const r = rng(503)
      fillShape(g, ink('#6a6448'), () => footPath(g, -9.3, 9.3, 0.28))
      fillShape(g, ink('#6f9248'), () => {
        for (let x = -9.0; x <= 9.0; x += 0.55) tuftPath(g, r, x, 0.75 + r() * 0.25, 6, 0.6)
      })
    },
    { w: 19, h: 1.15, name: 'paddy bank', bleed: true },
  )

  const rice = (seed: number) =>
    cutPiece(
      (g, ink) => {
        const r = rng(seed)
        fillShape(g, ink('#7a9a4a'), () => {
          footPath(g, -1.2, 1.2, 0.14)
          for (const x of [-0.6, 0, 0.6]) tuftPath(g, r, x, 1.25, 7, 0.8)
        })
        // grain heads nodding, each on its own stalk up from the clump (one connected cut)
        const heads = [[-0.9, 1.0, 0.6], [-0.2, 1.22, 0.2], [0.5, 1.15, -0.3], [1.0, 0.95, -0.7]] as const
        fillShape(g, ink('#7a9a4a'), () => {
          for (const [x, y] of heads) polyPath(g, [[x * 0.45 - 0.035, 0], [x * 0.45 + 0.035, 0], [x + 0.025, y - 0.12], [x - 0.025, y - 0.12]])
        })
        fillShape(g, ink('#d9b45a'), () => {
          for (const [x, y, a] of heads) ellPath(g, x, y, 0.08, 0.22, a)
        })
      },
      { w: 2.8, h: 1.45, name: 'rice' },
    )

  return {
    id: 'starry-paddies',
    sky: (P) => {
      wash(P, '#4f5f92', '#1b2550', [[0.3, '#34437a']])
      P.draw((g) => {
        const r = rng(504)
        // 銀河: a soft band of glows, dark lanes through it, dense stars along it
        for (let i = 0; i < 46; i += 1) {
          const [x, y] = galaxy(r())
          pool(g, x + (r() - 0.5) * 1.2, y + (r() - 0.5) * 1.0, 0.9 + r() * 1.3, 0.6 + r() * 0.6, i % 3 ? '#c8d0f0' : '#e8d8c0', 0.13)
        }
        for (let i = 0; i < 10; i += 1) {
          const [x, y] = galaxy(0.1 + r() * 0.8)
          pool(g, x, y - 0.1, 0.8, 0.22, '#1e2a58', 0.35)
        }
        stars(g, r, 200, { x0: -9.5, y0: 2.5, x1: 9.5, y1: 11.5 })
        for (let i = 0; i < 260; i += 1) {
          const [x, y] = galaxy(r())
          g.globalAlpha = 0.4 + r() * 0.5
          g.fillStyle = '#f6ecd6'
          g.beginPath()
          ellPath(g, x + (r() - 0.5) * 2.0, y + (r() - 0.5) * 1.5, 0.02 + r() * 0.025, 0.02 + r() * 0.025)
          g.fill()
        }
        g.globalAlpha = 1
      })
    },
    ground: (P) => {
      wash(P, '#3e5444', '#33493e')
      P.draw((g) => {
        const r = rng(505)
        // paddies: flooded squares between banks, holding the stars and a smear of the Milky Way
        const cols = [-9.5, -6.4, -3.3, -1.1, 1.1, 3.4, 6.4, 9.5]
        const rows = [0, 2.2, 4.6, 7.0, 9.2, 11.5]
        for (let i = 0; i < cols.length - 1; i += 1) {
          for (let j = 0; j < rows.length - 1; j += 1) {
            const path = i === 3 // the earth path up the middle to the farmhouse
            const x0 = cols[i] + 0.12
            const x1 = cols[i + 1] - 0.12
            const y0 = rows[j] + 0.12
            const y1 = rows[j + 1] - 0.12
            g.fillStyle = path ? '#7a7058' : '#2f4a62'
            g.beginPath()
            rectPath(g, x0, y0, x1 - x0, y1 - y0)
            g.fill()
            if (path) continue
            pool(g, (x0 + x1) / 2 + 0.6, (y0 + y1) / 2, (x1 - x0) * 0.5, (y1 - y0) * 0.3, '#8c98c8', 0.22)
            for (let k = 0; k < 14; k += 1) {
              g.fillStyle = `rgba(246,236,214,${0.4 + r() * 0.5})`
              g.beginPath()
              ellPath(g, x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 0.03, 0.03)
              g.fill()
            }
            // rows of seedlings
            g.fillStyle = 'rgba(111,143,74,0.85)'
            for (let x = x0 + 0.25; x < x1 - 0.1; x += 0.45) {
              for (let y = y0 + 0.25; y < y1 - 0.1; y += 0.5) {
                g.beginPath()
                ellPath(g, x + (r() - 0.5) * 0.06, y, 0.05, 0.07)
                g.fill()
              }
            }
          }
        }
        mottle(g, r, { x0: -9.5, y0: 0, x1: 9.5, y1: 11.5 }, ['#4a6044'], 10, [0.6, 1.2], 0.25)
      })
    },
    layers: {
      mountains: [{ object: cardOf(kit, mountains, { res: 0.7 }) }],
      farmstead: [{ object: cardOf(kit, farmstead) }],
      paddies: [{ object: cardOf(kit, embankment) }],
      rice: [
        { object: cardOf(kit, rice(506)), x: -7.4 },
        { object: cardOf(kit, rice(507)), x: 7.5 },
      ],
    },
    animal: pangolin(kit),
    life: together(
      skyLanterns(3, { x: [-6.5, 2.5], y: [3.2, 10.6], z: [0.9, 1.5] }),
      fireflies(9, { x: [-8.5, 8.5], y: [0.4, 2.2], z: [6.5, 10.5] }, '#e6ef8c'),
    ),
  }
}
