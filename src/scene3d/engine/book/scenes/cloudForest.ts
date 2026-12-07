import { rng } from '../../../../vendor/papercraft/paperkit-2d.js'
import type { Kit } from '../../types'
import { blackBear } from '../animals/bear'
import {
  coniferPath,
  crownPath,
  ellPath,
  fillShape,
  footPath,
  heightAt,
  halo,
  leafPath,
  mottle,
  moonOnStalk,
  polyPath,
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

const MOON = { x: -5.4, height: 9.7, r: 1.0 }

/** 雲海檜林: Yushan's ridge over a sea of cloud, the Alishan forest train on the near ridge, the old red cypress. */
export function cloudForest(kit: Kit): SceneSpec {
  const yushan = cutPiece(
    (g, ink) => {
      const r = rng(101)
      // 玉山 main peak right of centre, its north peak's shoulder, the far range falling away left
      const far: Pt[] = [[-9.4, 2.8], [-7.6, 3.8], [-6.2, 3.3], [-4.4, 4.5], [-2.8, 4.0], [-1.0, 5.1], [0.6, 4.7], [2.1, 6.3], [2.9, 6.9], [3.7, 6.2], [4.8, 5.6], [6.0, 5.9], [7.4, 4.5], [9.4, 3.5]]
      fillShape(g, ink('#5d6f96'), () => ridgePath(g, far, r, 0.12))
      // moonlit faces: the moon is up left
      fillShape(g, ink('#7a8cb2', 'print'), () => {
        polyPath(g, [[2.9, 6.9], [2.1, 6.3], [1.2, 4.6], [2.3, 5.0]])
        polyPath(g, [[-1.0, 5.1], [-2.0, 4.3], [-0.9, 4.4]])
        polyPath(g, [[6.0, 5.9], [5.2, 5.2], [6.0, 5.1]])
        polyPath(g, [[-4.4, 4.5], [-5.3, 3.7], [-4.3, 3.8]])
      })
      const near: Pt[] = [[-9.4, 1.7], [-6.8, 2.7], [-4.2, 2.0], [-1.6, 3.0], [1.2, 2.2], [4.0, 3.2], [6.6, 2.3], [9.4, 2.8]]
      fillShape(g, ink('#4b5e84'), () => ridgePath(g, near, r, 0.08))
    },
    { w: 19, h: 7.1, name: 'yushan', bleed: true, res: 48, layered: false },
  )

  const cloudSea = cutPiece(
    (g, ink) => {
      const r = rng(102)
      // 雲海: billows rolling up between Yushan and the near ridge, highest in the valley the train crosses
      const top = (x: number) => 2.7 + Math.cos(x * 0.33) * 0.5 - Math.abs(x) * 0.05
      fillShape(g, ink('#c4cde0'), () => {
        rectPath(g, -9.4, 0, 18.8, 2.2)
        for (let x = -9.0; x <= 9.0; x += 0.8 + r() * 0.5) ellPath(g, x, top(x) - 0.3, 0.8 + r() * 0.5, 0.5 + r() * 0.35)
      })
      fillShape(g, ink('#e3e7f0'), () => {
        for (let x = -8.6; x <= 8.6; x += 1.3 + r() * 0.7) ellPath(g, x, top(x) - 0.75 + r() * 0.2, 0.9 + r() * 0.4, 0.4 + r() * 0.2)
      })
      fillShape(g, ink('#a9b5cf', 'print'), () => {
        for (let x = -9.0; x <= 9.0; x += 1.2 + r() * 0.6) ellPath(g, x, top(x) - 1.25, 1.0, 0.1)
      })
    },
    { w: 19, h: 3.9, name: 'cloud sea', bleed: true },
  )

  const ridgeLine: Pt[] = [[-9.4, 2.0], [-6.5, 2.4], [-3.5, 1.7], [-1.0, 1.1], [2.0, 1.0], [5.0, 1.4], [7.6, 2.1], [9.4, 1.8]]
  const train = { x0: -2.2, cars: 3, len: 1.45, h: 0.62 }
  const trainY = (x: number) => heightAt(ridgeLine, x) + 0.05
  const windows = (g: CanvasRenderingContext2D, scale = 1) => {
    for (let c = 0; c < train.cars; c += 1) {
      const x = train.x0 + c * (train.len + 0.1)
      const y = trainY(x + train.len / 2)
      for (let k = 0; k < 4; k += 1) rectPath(g, x + 0.16 + k * 0.32, y + 0.3, 0.2 * scale, 0.17 * scale)
    }
  }
  const ridgeForest = withGlow(
    cutPiece(
      (g, ink) => {
        const r = rng(103)
        fillShape(g, ink('#3f5c4d'), () => ridgePath(g, ridgeLine, r, 0.05))
        // conifers tall on the flanks; the middle stays low so the bear's head reads against the cloud sea
        fillShape(g, ink('#33503f'), () => {
          for (const [x, h] of [[-8.9, 2.6], [-8.1, 3.3], [-7.2, 2.9], [-6.3, 3.6], [-5.4, 3.0], [-4.5, 2.4], [-3.7, 1.9], [5.0, 2.0], [5.8, 2.7], [6.6, 3.3], [7.4, 3.8], [8.3, 3.1], [9.0, 2.6]] as const)
            coniferPath(g, x, heightAt(ridgeLine, x) - 0.1, h, h * 0.42)
        })
        // 阿里山林業鐵路: the little red train on the ridge, its windows lit
        fillShape(g, ink('#2b2426'), () => rectPath(g, train.x0 - 0.2, trainY(train.x0) - 0.06, train.cars * (train.len + 0.1) + 0.3, 0.1))
        for (let c = 0; c < train.cars; c += 1) {
          const x = train.x0 + c * (train.len + 0.1)
          const y = trainY(x + train.len / 2)
          fillShape(g, ink('#b4524a'), () => rectPath(g, x, y, train.len, train.h))
          fillShape(g, ink('#2b2426'), () => rectPath(g, x - 0.04, y + train.h, train.len + 0.08, 0.1))
          fillShape(g, ink('#efdcae', 'print'), () => rectPath(g, x, y + 0.12, train.len, 0.07))
        }
        fillShape(g, ink('#f2c46a', 'print'), () => windows(g))
        // the loco's lamp at the front (right)
        fillShape(g, ink('#f6ecd6', 'print'), () => ellPath(g, train.x0 + train.cars * (train.len + 0.1) - 0.05, trainY(1.9) + 0.25, 0.07, 0.07))
      },
      { w: 19, h: 6.4, name: 'ridge forest', bleed: true },
    ),
    (g) => windows(g),
  )

  const cypress = cutPiece(
    (g, ink) => {
      const r = rng(104)
      // the old red cypress (紅檜) the bear leans on: a fluted trunk on buttress roots, crowns of flat sprays
      fillShape(g, ink('#7d4636'), () => {
        polyPath(g, [[-1.9, 0], [1.9, 0], [1.1, 0.6], [0.95, 1.6], [0.85, 6.9], [-0.85, 6.9], [-0.95, 1.6], [-1.1, 0.6]])
        polyPath(g, [[0.6, 5.9], [2.8, 7.0], [2.7, 7.25], [0.5, 6.3]])
        polyPath(g, [[-0.6, 5.6], [-2.6, 6.6], [-2.5, 6.85], [-0.5, 6.0]])
      })
      fillShape(g, ink('#9c5c46', 'print'), () => {
        for (let x = -0.62; x < 0.7; x += 0.21 + r() * 0.08) rectPath(g, x, 0.3, 0.05, 6.1 + r() * 0.3)
      })
      fillShape(g, ink('#2f5844'), () => {
        crownPath(g, r, 0, 7.15, 4.0, 1.3, 6)
        crownPath(g, r, 2.8, 6.9, 2.2, 1.0, 5)
        crownPath(g, r, -2.6, 6.6, 2.2, 1.0, 5)
      })
      fillShape(g, ink('#3f6d52', 'print'), () => {
        for (let i = 0; i < 9; i += 1) ellPath(g, -2.8 + i * 0.7, 7.0 + r() * 0.5, 0.34, 0.08, 0.2)
      })
      // a younger cypress at the right edge and ferns between, all on one fold tab
      fillShape(g, ink('#2f5844'), () => {
        coniferPath(g, 7.2, 0, 5.2, 2.1, 5)
        coniferPath(g, 8.6, 0, 3.6, 1.5, 4)
        coniferPath(g, -7.6, 0, 4.4, 1.8, 4)
      })
      fillShape(g, ink('#4a7a56'), () => {
        footPath(g, -8.8, 9.2, 0.2)
        for (const x of [-5.6, -4.4, 3.4, 4.8, 6.0]) tuftPath(g, r, x, 1.1 + r() * 0.4, 8, 1.3)
      })
    },
    { w: 19, h: 7.9, name: 'red cypress', bleed: true },
  )

  const fern = (seed: number) =>
    cutPiece(
      (g, ink) => {
        const r = rng(seed)
        fillShape(g, ink('#4f805a'), () => {
          footPath(g, -1.3, 1.3, 0.15)
          for (let i = 0; i < 7; i += 1) {
            const a = Math.PI / 2 + (i / 6 - 0.5) * 1.9
            leafPath(g, (i / 6 - 0.5) * 0.8, 0.05, 1.05 + r() * 0.25, a, 0.32)
          }
        })
        fillShape(g, ink('#6f9a62', 'print'), () => {
          for (let i = 0; i < 7; i += 1) {
            const a = Math.PI / 2 + (i / 6 - 0.5) * 1.9
            leafPath(g, (i / 6 - 0.5) * 0.8, 0.05, 0.9, a, 0.04)
          }
        })
      },
      { w: 2.9, h: 1.35, name: 'fern' },
    )

  return {
    id: 'cloud-forest',
    sky: (P) => {
      wash(P, '#5b6f9e', '#25325c', [[0.35, '#3d4f80']])
      P.draw((g) => {
        const r = rng(105)
        halo(g, MOON.x, MOON.height - MOON.r - 1.0, MOON.r)
        stars(g, r, 170, { x0: -9.5, y0: 4.2, x1: 9.5, y1: 11.5 })
        mottle(g, r, { x0: -9.5, y0: 1.5, x1: 9.5, y1: 4.5 }, ['#8090b8', '#6f80aa'], 10, [1.4, 2.6], 0.18)
      })
    },
    ground: (P) => {
      wash(P, '#4f6a52', '#3c5650')
      P.draw((g) => {
        const r = rng(106)
        mottle(g, r, { x0: -9.5, y0: 0, x1: 9.5, y1: 11.5 }, ['#5f7c58', '#41604a', '#6a7d55'], 40, [0.5, 1.6], 0.35)
        // fallen needles
        g.fillStyle = 'rgba(122,90,58,0.45)'
        for (let i = 0; i < 420; i += 1) {
          g.beginPath()
          ellPath(g, -9.4 + r() * 18.8, r() * 11.4, 0.09, 0.012, r() * Math.PI)
          g.fill()
        }
        // stepping stones from the reader's edge up to the bear
        for (const [x, y, s] of [[2.6, 0.7, 0.5], [2.0, 1.7, 0.45], [1.5, 2.6, 0.42], [1.2, 3.5, 0.4]] as const) {
          g.fillStyle = 'rgba(30,40,40,0.35)'
          g.beginPath()
          ellPath(g, x + 0.06, y - 0.06, s, s * 0.62)
          g.fill()
          g.fillStyle = '#8c9188'
          g.beginPath()
          ellPath(g, x, y, s, s * 0.62)
          g.fill()
        }
      })
    },
    layers: {
      yushan: [{ object: cardOf(kit, yushan, { res: 0.7 }) }, { object: cardOf(kit, moonOnStalk(MOON.height, MOON.r), { glowColor: '#f3ead2', glow: 1.6 }), x: MOON.x, dz: -0.06 }],
      'cloud-sea': [{ object: cardOf(kit, cloudSea, { res: 0.8 }) }],
      'ridge-forest': [{ object: cardOf(kit, ridgeForest) }],
      'red-cypress': [{ object: cardOf(kit, cypress) }],
      foreground: [
        { object: cardOf(kit, fern(107)), x: -6.8 },
        { object: cardOf(kit, fern(108)), x: 7.2 },
      ],
    },
    animal: blackBear(kit),
  }
}
