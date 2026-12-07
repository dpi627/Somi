// Prints for the desk objects: cypress wood, felt, brushed tin, kraft, the record's grooves, the Hakka floral record
// labels and the record sleeves. Every paint draws in card units, y up (on a lying card: away from the reader).
import type { TrackId } from '../../../types/somi'
import { rng, type Ctx, type Paint, type Painter } from '../../../vendor/papercraft/paperkit-2d.js'
import { ellPath, fillShape, leafPath, polyPath, rectPath, type Pt } from '../book/scenes/art'
import { CEDAR, CEDAR_DARK, CORE, INK, LIGHT, NIGHT } from '../palette'

/** Cypress (檜木): warm wood with long soft grain lines running along x (or along y). */
export function cypress(seed: number, { base = CEDAR, along = 'x' as 'x' | 'y', inlay = false } = {}): Paint {
  return (P) => {
    P.fill(base)
    P.draw((g) => {
      const r = rng(seed)
      const { x0, y0, x1, y1 } = P.box
      if (along === 'y') {
        g.translate((x0 + x1) / 2, (y0 + y1) / 2)
        g.rotate(Math.PI / 2)
        g.translate(-(y0 + y1) / 2, -(x0 + x1) / 2)
      }
      const [a0, a1, b0, b1] = along === 'y' ? [y0, y1, x0, x1] : [x0, x1, y0, y1]
      g.lineCap = 'round'
      const rows = Math.max(3, Math.ceil((b1 - b0) / 0.16))
      for (let i = 0; i < rows; i += 1) {
        const b = b0 + ((i + r()) * (b1 - b0)) / rows
        g.strokeStyle = r() < 0.7 ? CEDAR_DARK : '#c08a5c'
        g.globalAlpha = 0.1 + r() * 0.2
        g.lineWidth = 0.015 + r() * 0.045
        const f = 0.4 + r() * 0.5
        const ph = r() * 6
        g.beginPath()
        for (let a = a0 - 0.1; a <= a1 + 0.2; a += 0.15) {
          const y = b + Math.sin(a * f + ph) * 0.05 + Math.sin(a * 2.3 + ph) * 0.015
          if (a === a0 - 0.1) g.moveTo(a, y)
          else g.lineTo(a, y)
        }
        g.stroke()
      }
      g.globalAlpha = 1
    })
    if (inlay) {
      // a thin darker inlay a little in from the edge, the way a good plinth is finished
      P.draw((g) => {
        const { x0, y0, x1, y1 } = P.box
        const m = 0.28
        g.strokeStyle = CEDAR_DARK
        g.globalAlpha = 0.55
        g.lineWidth = 0.05
        g.strokeRect(x0 + m, y0 + m, x1 - x0 - 2 * m, y1 - y0 - 2 * m)
        g.globalAlpha = 1
      })
    }
    P.innerShade(CEDAR_DARK, { alpha: 0.25, blurPx: 14 })
  }
}

/** Brushed tin: a pale grey with fine streaks along x. */
export function tin(seed: number, base = '#b9b8b0'): Paint {
  return (P) => {
    P.fill(base)
    P.draw((g) => {
      const r = rng(seed)
      const { x0, y0, x1, y1 } = P.box
      for (let i = 0; i < 40; i += 1) {
        const y = y0 + r() * (y1 - y0)
        g.fillStyle = r() < 0.5 ? '#ffffff' : '#5a5850'
        g.globalAlpha = 0.05 + r() * 0.07
        g.fillRect(x0, y, x1 - x0, 0.01 + r() * 0.03)
      }
      g.globalAlpha = 1
    })
  }
}

/** Felt (the platter's mat): soft and quiet. */
export function felt(color: string): Paint {
  return (P) => {
    P.fill(color)
    P.felt(0.9)
    P.innerShade('#0d1024', { alpha: 0.35, blurPx: 12 })
  }
}

/** Kraft card, with darker straps across the corners and a few fibre flecks. */
export function kraft(seed: number, { base = '#b08a5a', straps = true, hole = false } = {}): Paint {
  return (P) => {
    P.fill(base)
    P.felt(0.5)
    const { x0, y0, x1, y1 } = P.box
    if (straps) {
      P.layer((g) => {
        g.fillRect(x0, y0, 0.32, y1 - y0)
        g.fillRect(x1 - 0.32, y0, 0.32, y1 - y0)
      }, '#94704a', { depth: 0.5, lip: 0.4 })
    }
    if (hole) {
      // a printed hand-hole, dark as the crate's inside
      P.draw((g) => {
        fillShape(g, '#3a2a1c', () => ellPath(g, (x0 + x1) / 2, y1 - 0.42, 0.7, 0.2))
      })
    }
    P.draw((g) => {
      const r = rng(seed)
      for (let i = 0; i < 30; i += 1) {
        g.fillStyle = r() < 0.5 ? '#7a5a36' : '#d0b080'
        g.globalAlpha = 0.25
        g.fillRect(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 0.05 + r() * 0.12, 0.012)
      }
      g.globalAlpha = 1
    })
    P.innerShade('#4a2e14', { alpha: 0.3, blurPx: 10 })
  }
}

/** A record: near-ink vinyl with its grooves, from the label out to the rim, round a centre at (0, cy). */
export function vinyl(radius: number, labelRadius: number, cy = 0): Paint {
  return (P) => {
    P.fill('#24202c')
    P.draw((g) => {
      g.translate(0, cy)
      const r = rng(17)
      g.lineWidth = 0.012
      for (let rr = labelRadius + 0.12; rr < radius - 0.08; rr += 0.055) {
        g.strokeStyle = r() < 0.5 ? '#6a6488' : '#3c3850'
        g.globalAlpha = 0.25 + r() * 0.25
        g.beginPath()
        g.arc(0, 0, rr, 0, Math.PI * 2)
        g.stroke()
      }
      // the quiet gaps between pieces on the record
      g.globalAlpha = 0.6
      g.strokeStyle = '#17141e'
      g.lineWidth = 0.06
      for (const k of [0.38, 0.62, 0.82]) {
        g.beginPath()
        g.arc(0, 0, labelRadius + (radius - labelRadius) * k, 0, Math.PI * 2)
        g.stroke()
      }
      g.globalAlpha = 1
    })
  }
}

/** Hakka floral cloth (客家花布) per record: the cloth, its peonies, their hearts and the leaves. */
const LABELS: Record<TrackId, { cloth: string; flower: string; heart: string; leaf: string }> = {
  'cloud-forest': { cloth: '#b4524a', flower: '#f0cdb8', heart: LIGHT, leaf: '#4f6b5a' },
  'firefly-creek': { cloth: '#efdcae', flower: '#b4524a', heart: LIGHT, leaf: '#56795a' },
  'moon-tide': { cloth: '#d99a92', flower: CORE, heart: '#4d6a8a', leaf: '#4d6a8a' },
  'bamboo-rain': { cloth: '#d9a441', flower: '#b4524a', heart: CORE, leaf: '#6f8a5e' },
  'starry-paddies': { cloth: '#3a4f86', flower: CORE, heart: LIGHT, leaf: '#6f8a5e' },
}

/** One peony: two rings of round petals and a heart, cut as paper layers. */
function peony(P: Painter, x: number, y: number, s: number, flower: string, heart: string) {
  P.layer((g) =>
    fillShape(g, flower, () => {
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2
        ellPath(g, x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, s * 0.5, s * 0.5)
      }
    }), flower, { depth: 0.35 })
  P.layer((g) =>
    fillShape(g, flower, () => {
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 + 0.4
        ellPath(g, x + Math.cos(a) * s * 0.3, y + Math.sin(a) * s * 0.3, s * 0.3, s * 0.3)
      }
    }), flower, { depth: 0.3, shade: 1.4 })
  P.layer((g) => fillShape(g, heart, () => ellPath(g, x, y, s * 0.2, s * 0.2)), heart, { depth: 0.25 })
}

/** The record's label: the record's own Hakka floral cloth round the spindle hole. */
export function hakkaLabel(id: TrackId, radius: number): Paint {
  const c = LABELS[id]
  return (P) => {
    P.fill(c.cloth)
    // a scatter of tiny dots woven into the cloth
    P.draw((g) => {
      const r = rng(5)
      g.fillStyle = c.flower
      g.globalAlpha = 0.35
      for (let i = 0; i < 40; i += 1) {
        const a = r() * Math.PI * 2
        const d = Math.sqrt(r()) * radius
        g.beginPath()
        g.arc(Math.cos(a) * d, Math.sin(a) * d, radius * 0.025, 0, Math.PI * 2)
        g.fill()
      }
      g.globalAlpha = 1
    })
    const s = radius * 0.3
    P.layer((g) =>
      fillShape(g, c.leaf, () => {
        for (let i = 0; i < 3; i += 1) {
          const a = (i / 3) * Math.PI * 2 + 0.9
          const x = Math.cos(a) * radius * 0.56
          const y = Math.sin(a) * radius * 0.56
          leafPath(g, x, y, s * 1.5, a + 2.2, 0.42)
          leafPath(g, x, y, s * 1.3, a - 2.0, 0.42)
        }
      }), c.leaf, { depth: 0.3 })
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2 + 0.9
      peony(P, Math.cos(a) * radius * 0.56, Math.sin(a) * radius * 0.56, s, c.flower, c.heart)
    }
    // the spindle hole
    P.draw((g) => fillShape(g, '#1a1620', () => ellPath(g, 0, 0, radius * 0.07, radius * 0.07)))
  }
}

/** The motif each sleeve carries (drawn over its sky, ground and moon). */
type Motif = (g: Ctx, s: number) => void
const MOTIFS: Record<TrackId, Motif> = {
  'cloud-forest': (g, s) => {
    fillShape(g, '#5e7a86', () => polyPath(g, [[-0.5 * s, 0.1 * s], [-0.18 * s, 0.32 * s], [0.02 * s, 0.18 * s], [0.25 * s, 0.38 * s], [0.5 * s, 0.12 * s], [0.5 * s, 0], [-0.5 * s, 0]]))
    fillShape(g, CORE, () => {
      for (const [x, y, rx] of [[-0.28, 0.12, 0.16], [-0.08, 0.1, 0.14], [0.16, 0.13, 0.17], [0.36, 0.1, 0.12]] as const) ellPath(g, x * s, y * s, rx * s, 0.05 * s)
    })
  },
  'firefly-creek': (g, s) => {
    fillShape(g, '#6a90a8', () => polyPath(g, [[-0.5 * s, 0.03 * s], [-0.1 * s, 0.07 * s], [0.2 * s, 0.02 * s], [0.5 * s, 0.06 * s], [0.5 * s, -0.02 * s], [-0.5 * s, -0.02 * s]]))
    fillShape(g, LIGHT, () => {
      for (const [x, y] of [[-0.3, 0.3], [-0.12, 0.22], [0.08, 0.36], [0.26, 0.24], [0.36, 0.4], [-0.38, 0.44]] as const) ellPath(g, x * s, y * s, 0.025 * s, 0.025 * s)
    })
  },
  'moon-tide': (g, s) => {
    g.strokeStyle = CORE
    g.lineWidth = 0.025 * s
    g.lineCap = 'round'
    for (const y of [0.05, 0.14]) {
      g.beginPath()
      for (let x = -0.5; x <= 0.5; x += 0.05) {
        const yy = (y + Math.sin(x * 14 + y * 20) * 0.02) * s
        if (x === -0.5) g.moveTo(x * s, yy)
        else g.lineTo(x * s, yy)
      }
      g.stroke()
    }
  },
  'bamboo-rain': (g, s) => {
    fillShape(g, '#7f9a6a', () => {
      for (const x of [-0.32, -0.2, 0.22, 0.34]) rectPath(g, x * s, 0, 0.035 * s, 0.6 * s)
    })
    g.strokeStyle = '#c9d6e6'
    g.globalAlpha = 0.6
    g.lineWidth = 0.01 * s
    for (let i = 0; i < 12; i += 1) {
      const x = (-0.45 + (i * 0.083) % 0.9) * s
      const y = (0.2 + ((i * 0.37) % 0.5)) * s
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x - 0.02 * s, y - 0.08 * s)
      g.stroke()
    }
    g.globalAlpha = 1
  },
  'starry-paddies': (g, s) => {
    g.strokeStyle = '#8fa88a'
    g.lineWidth = 0.012 * s
    for (const y of [0.03, 0.08, 0.13]) {
      g.beginPath()
      g.moveTo(-0.5 * s, y * s)
      g.lineTo(0.5 * s, y * s)
      g.stroke()
    }
    fillShape(g, LIGHT, () => polyPath(g, [[0.18 * s, 0.34 * s], [0.26 * s, 0.34 * s], [0.28 * s, 0.46 * s], [0.16 * s, 0.46 * s]]))
  },
}

/**
 * A record sleeve, s units square, centred on x with its base on y = 0: the habitat's night sky and ground, its
 * moon, its motif, and a band of the record's floral cloth along the foot (each sleeve reads by colour and picture,
 * there is no type on it).
 */
export function sleeveArt(id: TrackId, palette: { sky: string; ground: string; lead: string }, s: number): Paint {
  return (P) => {
    P.gradient(palette.sky, palette.ground, 0)
    P.draw((g) => {
      g.translate(0, s * 0.42)
      // the moon
      fillShape(g, NIGHT.moon, () => ellPath(g, 0.24 * s, 0.32 * s, 0.09 * s, 0.09 * s))
      fillShape(g, palette.lead, () => polyPath(g, [[-0.5 * s, -0.1 * s], [-0.2 * s, 0.02 * s], [0.1 * s, -0.04 * s], [0.5 * s, 0.04 * s], [0.5 * s, -0.42 * s], [-0.5 * s, -0.42 * s]] as Pt[]))
      MOTIFS[id](g, s)
    })
    const cloth = LABELS[id]
    P.layer((g) => g.fillRect(-s / 2, 0, s, s * 0.14), cloth.cloth, { depth: 0.4 })
    P.draw((g) => {
      g.fillStyle = cloth.flower
      for (let i = 0; i < 6; i += 1) {
        g.beginPath()
        g.arc(-s / 2 + (i + 0.5) * (s / 6), s * 0.07, s * 0.03, 0, Math.PI * 2)
        g.fill()
      }
    })
    P.innerShade(INK, { alpha: 0.25, blurPx: 8 })
  }
}
