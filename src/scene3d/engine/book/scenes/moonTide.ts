import { rng } from '../../../../vendor/papercraft/paperkit-2d.js'
import type { Kit } from '../../types'
import { pinkDolphin } from '../animals/dolphin'
import {
  ellPath,
  fillShape,
  footPath,
  halo,
  moonOnStalk,
  polyPath,
  rectPath,
  stars,
  stoneRowPath,
  wash,
  withGlow,
  type Pt,
} from './art'
import { cutPiece } from './cut'
import { cardOf, type SceneSpec } from './kit'
import { glints } from './life'

const MOON = { x: -3.9, height: 10.2, r: 1.15 }
const LIGHTHOUSE = { x: 6.6, base: 1.0, top: 3.5 }

/** A heart outline (the stone weir's walls), point toward the reader, as points. */
function heart(cx: number, cy: number, s: number): Pt[] {
  const pts: Pt[] = []
  for (let i = 0; i < 64; i += 1) {
    const t = (i / 64) * Math.PI * 2
    const x = 16 * Math.sin(t) ** 3
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)
    pts.push([cx + (x / 17) * s, cy + (y / 17) * s])
  }
  return pts
}

/** 月光潮汐: Penghu's flat islands and the Xiyu lighthouse, rolling waves, the double-heart stone weir, basalt. */
export function moonTide(kit: Kit): SceneSpec {
  const lamp = (g: CanvasRenderingContext2D) => rectPath(g, LIGHTHOUSE.x - 0.2, LIGHTHOUSE.top, 0.4, 0.36)
  const islands = withGlow(
    cutPiece(
      (g, ink) => {
        // 澎湖 mesas: flat basalt tops, steep sides
        fillShape(g, ink('#4f5d7a'), () => {
          footPath(g, -9.4, 9.4, 0.16)
          polyPath(g, [[-9.4, 0], [-4.4, 0], [-4.9, 1.05], [-5.6, 1.3], [-8.6, 1.38], [-9.4, 1.2]])
          polyPath(g, [[1.4, 0], [9.4, 0], [9.4, 0.85], [8.2, 1.0], [5.0, 1.02], [3.2, 0.92], [2.0, 0.7]])
        })
        fillShape(g, ink('#63718f', 'print'), () => {
          polyPath(g, [[-8.6, 1.38], [-5.6, 1.3], [-5.8, 1.15], [-8.5, 1.22]])
          polyPath(g, [[3.2, 0.92], [5.0, 1.02], [4.9, 0.88], [3.3, 0.8]])
        })
        // 西嶼燈塔: the white tower, the lantern room, a dark cap, the keeper's house
        fillShape(g, ink('#e9e1cf'), () => {
          polyPath(g, [[LIGHTHOUSE.x - 0.26, LIGHTHOUSE.base], [LIGHTHOUSE.x + 0.26, LIGHTHOUSE.base], [LIGHTHOUSE.x + 0.18, LIGHTHOUSE.top], [LIGHTHOUSE.x - 0.18, LIGHTHOUSE.top]])
          rectPath(g, LIGHTHOUSE.x + 0.4, LIGHTHOUSE.base, 1.0, 0.5)
        })
        fillShape(g, ink('#f2c46a'), () => lamp(g))
        fillShape(g, ink('#2f3440'), () => {
          polyPath(g, [[LIGHTHOUSE.x - 0.28, LIGHTHOUSE.top + 0.36], [LIGHTHOUSE.x + 0.28, LIGHTHOUSE.top + 0.36], [LIGHTHOUSE.x, LIGHTHOUSE.top + 0.68]])
          rectPath(g, LIGHTHOUSE.x - 0.26, LIGHTHOUSE.top - 0.06, 0.52, 0.08)
          polyPath(g, [[LIGHTHOUSE.x + 0.34, LIGHTHOUSE.base + 0.5], [LIGHTHOUSE.x + 1.46, LIGHTHOUSE.base + 0.5], [LIGHTHOUSE.x + 0.9, LIGHTHOUSE.base + 0.82]])
        })
        fillShape(g, ink('#b4524a', 'print'), () => {
          rectPath(g, LIGHTHOUSE.x - 0.22, LIGHTHOUSE.base + 1.0, 0.44, 0.12)
          rectPath(g, LIGHTHOUSE.x - 0.2, LIGHTHOUSE.base + 1.9, 0.4, 0.12)
        })
      },
      { w: 19, h: 4.4, name: 'islands', bleed: true },
    ),
    lamp,
  )

  const waves = cutPiece(
    (g, ink) => {
      const r = rng(302)
      fillShape(g, ink('#4d6c90'), () => {
        rectPath(g, -9.4, 0, 18.8, 0.8)
        for (let x = -9.0; x <= 9.0; x += 1.1 + r() * 0.3) ellPath(g, x, 0.85, 0.75, 0.42 + r() * 0.15)
      })
      fillShape(g, ink('#6688ae'), () => {
        for (let x = -8.5; x <= 8.5; x += 1.5 + r() * 0.4) ellPath(g, x, 0.5, 0.9, 0.3)
      })
      fillShape(g, ink('#dfe6ee', 'print'), () => {
        for (let x = -9.0; x <= 9.0; x += 1.1 + r() * 0.3) ellPath(g, x + 0.2, 1.16 + r() * 0.05, 0.38, 0.06)
      })
    },
    { w: 19, h: 1.45, name: 'waves', bleed: true },
  )

  const weir = cutPiece(
    (g, ink) => {
      const r = rng(303)
      let stones: Array<[number, number, number, number]> = []
      fillShape(g, ink('#5f6672'), () => {
        footPath(g, -7.6, 7.6, 0.12)
        stones = stoneRowPath(g, r, -7.6, 7.6, 0.62)
      })
      fillShape(g, ink('#7c8490', 'print'), () => {
        for (const [x, y, rx, ry] of stones) ellPath(g, x - rx * 0.2, y + ry * 0.4, rx * 0.5, ry * 0.22)
      })
      fillShape(g, ink('#dfe6ee', 'print'), () => {
        for (let x = -7.4; x <= 7.4; x += 0.7 + r() * 0.4) ellPath(g, x, 0.1, 0.3, 0.05)
      })
    },
    { w: 16.4, h: 1.0, name: 'stone weir' },
  )

  const basalt = (seed: number, flip: number) =>
    cutPiece(
      (g, ink) => {
        const r = rng(seed)
        const cols: Array<[number, number, number]> = []
        const widths = Array.from({ length: 7 }, () => 0.32 + r() * 0.16)
        const span = widths.reduce((a, b) => a + b + 0.02, -0.02)
        for (let i = 0, x = -span / 2; i < 7; i += 1) {
          cols.push([x, widths[i], 0.55 + (1 - Math.abs(i - 2.5 * (1 + flip * 0.3)) / 4) * 0.8 + r() * 0.15])
          x += widths[i] + 0.02
        }
        fillShape(g, ink('#4b505b'), () => {
          footPath(g, -span / 2 - 0.05, span / 2 + 0.05, 0.12)
          for (const [x, w, h] of cols) rectPath(g, x, 0, w, h)
        })
        fillShape(g, ink('#6d7380', 'print'), () => {
          for (const [x, w, h] of cols) polyPath(g, [[x, h - 0.08], [x + w, h - 0.08], [x + w * 0.8, h], [x + w * 0.2, h]])
        })
        fillShape(g, ink('#3c4049', 'print'), () => {
          for (const [x, w, h] of cols) rectPath(g, x + w * 0.72, 0, w * 0.1, h - 0.1)
        })
      },
      { w: 3.7, h: 1.55, name: 'basalt' },
    )

  return {
    id: 'moon-tide',
    sky: (P) => {
      wash(P, '#5568a0', '#1f2c58', [[0.38, '#384a80']])
      P.draw((g) => {
        const r = rng(304)
        halo(g, MOON.x, MOON.height - MOON.r - 0.4, MOON.r * 1.1)
        stars(g, r, 120, { x0: -9.5, y0: 4.5, x1: 9.5, y1: 11.5 })
      })
    },
    ground: (P) => {
      wash(P, '#3f5e80', '#2c4468', [[0.08, '#456688']])
      P.draw((g) => {
        const r = rng(305)
        // the moon's road across the water, widening toward the reader
        for (let i = 0; i < 150; i += 1) {
          const y = 0.9 + r() * 10.5
          const half = 0.35 + (11.5 - y) * 0.22
          g.fillStyle = `rgba(243,234,210,${0.25 + r() * 0.45})`
          g.beginPath()
          ellPath(g, MOON.x + (r() - 0.5) * 2 * half, y, 0.12 + r() * 0.25, 0.025)
          g.fill()
        }
        // swells
        g.fillStyle = 'rgba(106,136,172,0.35)'
        for (let i = 0; i < 60; i += 1) {
          g.beginPath()
          ellPath(g, -9.4 + r() * 18.8, 1 + r() * 10.4, 0.5 + r() * 0.5, 0.04)
          g.fill()
        }
        // 雙心石滬: two hearts of stacked stone in the shallows, front right
        for (const [cx, cy, s] of [[3.2, 2.7, 1.25], [5.3, 2.3, 1.05]] as const) {
          g.fillStyle = 'rgba(78,112,130,0.6)'
          g.beginPath()
          polyPath(g, heart(cx, cy, s))
          g.fill()
          for (const [x, y] of heart(cx, cy, s)) {
            g.fillStyle = r() < 0.5 ? '#6f7680' : '#8a9099'
            g.beginPath()
            ellPath(g, x, y, 0.1 + r() * 0.04, 0.07)
            g.fill()
          }
        }
        // the sandy shore at the reader's edge and its line of foam
        g.fillStyle = '#c9b48a'
        g.beginPath()
        polyPath(g, [[-9.6, -0.1], [9.6, -0.1], [9.6, 0.55], ...Array.from({ length: 20 }, (_, i) => [9.6 - i * 1.01, 0.62 + Math.sin(i * 1.3) * 0.12] as const), [-9.6, 0.6]])
        g.fill()
        g.fillStyle = 'rgba(232,228,216,0.85)'
        for (let i = 0; i < 26; i += 1) {
          g.beginPath()
          ellPath(g, -9.3 + i * 0.74, 0.72 + Math.sin(i * 1.3) * 0.1, 0.4, 0.05)
          g.fill()
        }
      })
    },
    layers: {
      islands: [
        { object: cardOf(kit, islands, { res: 0.8 }) },
        { object: cardOf(kit, moonOnStalk(MOON.height, MOON.r), { glowColor: '#f3ead2', glow: 1.6 }), x: MOON.x, dz: -0.06 },
      ],
      sea: [{ object: cardOf(kit, waves) }],
      weir: [{ object: cardOf(kit, weir) }],
      basalt: [
        { object: cardOf(kit, basalt(306, -1)), x: -7.6 },
        { object: cardOf(kit, basalt(307, 1)), x: 7.7 },
      ],
    },
    animal: pinkDolphin(kit),
    life: glints(28, { x: [MOON.x - 2.4, MOON.x + 2.4], y: [0.025, 0.025], z: [1.0, 10.6] }),
  }
}
