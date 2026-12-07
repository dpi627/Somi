// Somi on the cover: the little god of sleep (Hypnos, Somnus) standing up from the shut book as a pop-up, asleep on
// its feet. Toy proportions, a big head; the Greek signs of the god kept (little wings at the temples, a poppy, a
// draped chiton) and made Taiwanese: a crown of 油桐花, the white tung blossom of the Hakka hills, in the curls.
import * as THREE from 'three'
import { drawnPiece, draw2 as D2, type Ctx } from '../../../vendor/papercraft/paperkit-2d.js'
import { FlapSpring } from '../../../vendor/papercraft/paper-motion.js'
import type { CoverPhase, CoverStir } from '../../contract'
import { ACCENT, CORE, INK, LIGHT } from '../palette'
import type { Kit } from '../types'
import { breathAt } from './animals/sleeper'
import { cardOf, tCardOf, type Piece } from './scenes/kit'

const SKIN = '#f3d9bf'
const BLUSH = '#e8a39a'
const HAIR = '#8a5638'
const CURL = '#6a3f28'
const ROBE = '#efe6d2'
const SLEEVE = '#e4d6b8'
const FOLD = '#d6c6a6'
const STOLE = '#5d5aa0'
const HEM = '#33467e'
const LEAF = '#5f7a46'
const STEM = '#7d9a5c'
const TUNG = '#fbf4e6'
const TUNG_HEART = '#d9786a'
const FEATHER_TIP = '#c4b6e0'

/** The drawing's height, crown included: the root is scaled from it to the height asked for. */
const DRAWN_H = 5.0
const HEAD = { x: 0, y: 3.56, r: 1.02 }
const EYES = [
  { x: -0.33, y: 3.42, r: 0.15 },
  { x: 0.35, y: 3.42, r: 0.15 },
] as const

/** A five-pointed star (the stole's print), point up. */
function starPath(g: Ctx, x: number, y: number, r: number) {
  g.beginPath()
  for (let i = 0; i < 10; i += 1) {
    const a = Math.PI / 2 + (i * Math.PI) / 5
    const k = i % 2 === 0 ? r : r * 0.45
    const px = x + Math.cos(a) * k
    const py = y + Math.sin(a) * k
    if (i === 0) g.moveTo(px, py)
    else g.lineTo(px, py)
  }
  g.closePath()
  g.fill()
}

/** A tung blossom: five round white petals round a rosy heart, a little turned. */
function tungBlossom(g: Ctx, ink: (c: string, how?: 'print') => string, x: number, y: number, r: number, turn: number) {
  g.fillStyle = ink(TUNG)
  for (let i = 0; i < 5; i += 1) {
    const a = turn + (i * Math.PI * 2) / 5
    D2.ell(g, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5, r * 0.42, a)
  }
  g.fillStyle = ink(TUNG_HEART, 'print')
  D2.ell(g, x, y, r * 0.24, r * 0.24)
  g.fillStyle = ink('#f2c46a', 'print')
  D2.ell(g, x, y, r * 0.1, r * 0.1)
}

/** The whole figure as one cut silhouette: feet on y = 0, centred on x = 0, facing the reader. */
function bodyPiece(): Piece {
  return drawnPiece(
    (g, ink) => {
      // curls behind the head, hanging to the jaw at the sides
      g.fillStyle = ink(HAIR)
      D2.ell(g, HEAD.x, HEAD.y + 0.06, HEAD.r * 1.1, HEAD.r * 1.02)
      for (let i = 0; i <= 8; i += 1) {
        const a = Math.PI * (-0.12 + (i / 8) * 1.24)
        D2.ell(g, HEAD.x + Math.cos(a) * HEAD.r * 1.02, HEAD.y + 0.06 + Math.sin(a) * HEAD.r * 0.98, 0.3, 0.28)
      }
      D2.ell(g, -0.98, 3.06, 0.27, 0.32)
      D2.ell(g, 0.98, 3.06, 0.27, 0.32)
      // bare feet under the hem, soles just on the fold line (below it they would be cut off)
      g.fillStyle = ink(SKIN)
      D2.ell(g, -0.34, 0.16, 0.27, 0.15)
      D2.ell(g, 0.36, 0.16, 0.27, 0.15)
      // the chiton: a bell from the shoulders, scalloped at the hem
      g.fillStyle = ink(ROBE)
      D2.poly(g, [
        [-1.06, 0.24],
        [1.06, 0.24],
        [0.64, 2.62],
        [-0.64, 2.62],
      ])
      for (let i = 0; i < 6; i += 1) D2.ell(g, -0.88 + i * 0.352, 0.27, 0.2, 0.12)
      D2.ell(g, -0.56, 2.48, 0.34, 0.26)
      D2.ell(g, 0.56, 2.48, 0.34, 0.26)
      // its folds
      g.fillStyle = ink(FOLD, 'print')
      D2.ell(g, -0.48, 1.25, 0.05, 0.78, -0.1)
      D2.ell(g, 0.02, 1.1, 0.05, 0.82)
      D2.ell(g, 0.5, 1.2, 0.05, 0.74, 0.12)
      // the hem band, navy with gold studs
      g.fillStyle = ink(HEM)
      D2.poly(g, [
        [-1.08, 0.2],
        [1.08, 0.2],
        [1.02, 0.52],
        [-1.02, 0.52],
      ])
      g.fillStyle = ink(LIGHT, 'print')
      for (let i = 0; i < 7; i += 1) D2.rect(g, -0.9 + i * 0.3 - 0.06, 0.3, 0.12, 0.12, 0.02)
      // the stole over one shoulder, printed with stars
      g.fillStyle = ink(STOLE)
      D2.poly(g, [
        [-0.74, 2.66],
        [-0.22, 2.7],
        [1.04, 1.28],
        [1.0, 0.7],
        [0.56, 0.78],
        [-0.2, 1.86],
      ])
      g.fillStyle = ink(LIGHT, 'print')
      for (const [x, y, r] of [
        [-0.42, 2.35, 0.1],
        [0.2, 1.72, 0.12],
        [0.72, 1.12, 0.1],
        [0.05, 2.12, 0.06],
        [0.62, 1.5, 0.06],
      ] as const)
        starPath(g, x, y, r)
      // sleeves folded in toward the chest, gold at the cuffs, the two small hands together round the poppy's stem
      g.fillStyle = ink(SLEEVE)
      D2.ell(g, -0.6, 2.02, 0.21, 0.44, 0.8)
      D2.ell(g, 0.6, 2.0, 0.21, 0.44, -0.8)
      g.fillStyle = ink(LIGHT, 'print')
      D2.ell(g, -0.33, 1.8, 0.1, 0.17, 0.8)
      D2.ell(g, 0.33, 1.78, 0.1, 0.17, -0.8)
      g.fillStyle = ink(SKIN)
      D2.ell(g, -0.15, 1.7, 0.14, 0.12)
      D2.ell(g, 0.13, 1.68, 0.14, 0.12)
      // neck, face
      D2.ell(g, 0, 2.66, 0.2, 0.16)
      D2.ell(g, HEAD.x, HEAD.y - 0.1, 0.86, 0.8)
      // the fringe
      g.fillStyle = ink(HAIR)
      D2.ell(g, -0.48, 4.12, 0.38, 0.25, 0.32)
      D2.ell(g, 0.06, 4.22, 0.42, 0.25)
      D2.ell(g, 0.54, 4.1, 0.36, 0.23, -0.32)
      g.fillStyle = ink(CURL, 'print')
      for (const [x, y] of [
        [-0.86, 3.9],
        [0.9, 3.92],
        [-0.2, 4.34],
        [0.42, 4.32],
        [-1.02, 3.4],
        [1.04, 3.42],
      ] as const)
        D2.ell(g, x, y, 0.1, 0.07, x * 0.6)
      // the crown: leaves, then five tung blossoms along the top of the curls
      g.fillStyle = ink(LEAF)
      for (let i = 0; i < 6; i += 1) {
        const a = Math.PI * (0.16 + (i / 5) * 0.68)
        D2.ell(g, HEAD.x + Math.cos(a) * 1.06, HEAD.y + 0.1 + Math.sin(a) * 0.98, 0.2, 0.09, a + Math.PI / 2)
      }
      for (let i = 0; i < 5; i += 1) {
        const a = Math.PI * (0.2 + (i / 4) * 0.6)
        tungBlossom(g, ink, HEAD.x + Math.cos(a) * 1.04, HEAD.y + 0.12 + Math.sin(a) * 0.98, 0.25, i * 0.7)
      }
      // fast asleep: closed eyes as two soft lash curves, blush, a small round mouth breathing
      g.fillStyle = ink(CURL, 'print')
      for (const eye of EYES) {
        const r = eye.r
        g.beginPath()
        g.ellipse(eye.x, eye.y + r * 0.35, r * 1.05, r * 0.72, 0, Math.PI * 1.05, Math.PI * 1.95, false)
        g.ellipse(eye.x, eye.y + r * 0.35, r * 1.05, r * 0.5, 0, Math.PI * 1.95, Math.PI * 1.05, true)
        g.fill()
        for (const k of [-0.7, 0, 0.7]) D2.ell(g, eye.x + k * r * 0.9, eye.y - r * 0.42 + Math.abs(k) * r * 0.12, 0.022, 0.055, k * 0.5)
      }
      g.fillStyle = ink(BLUSH, 'print')
      D2.ell(g, -0.56, 3.16, 0.17, 0.085)
      D2.ell(g, 0.58, 3.16, 0.17, 0.085)
      g.fillStyle = ink('#b8665e', 'print')
      D2.ell(g, 0.02, 3.06, 0.075, 0.05)
    },
    { w: 2.9, h: DRAWN_H, name: 'somi' },
  )
}

/** A little wing for the temple: three cream feathers fanning up and back, lilac at the tips (drawn for the right side). */
function wingPiece(): Piece {
  return drawnPiece(
    (g, ink) => {
      // drawn WING_LIFT above the fold line, so the lowest feather is not cut off there
      for (const [x, y, rx, ry, a] of [
        [-0.1, 0.3, 0.5, 0.17, 0.4],
        [-0.04, 0.58, 0.5, 0.17, 0.82],
        [-0.2, 0.82, 0.42, 0.15, 1.18],
      ] as const) {
        g.fillStyle = ink(TUNG)
        D2.ell(g, x, y, rx, ry, a)
        g.fillStyle = ink(FEATHER_TIP, 'print')
        D2.ell(g, x + Math.cos(a) * rx * 0.62, y + Math.sin(a) * rx * 0.62, rx * 0.36, ry * 0.7, a)
      }
      g.fillStyle = ink(CORE)
      D2.ell(g, -0.42, 0.2, 0.17, 0.14)
    },
    { w: 1.3, h: 1.32, name: 'somi wing' },
  )
}

/** The poppy held in both hands: a stem from the hands up beside the face, a red flower with a dark heart. */
function poppyPiece(): Piece {
  return drawnPiece(
    (g, ink) => {
      g.fillStyle = ink(STEM)
      D2.poly(g, [
        [0.22, 0],
        [0.32, 0],
        [0.0, 0.98],
        [-0.1, 0.95],
      ])
      D2.ell(g, 0.2, 0.42, 0.2, 0.08, 1.1)
      g.fillStyle = ink(ACCENT)
      D2.ell(g, -0.24, 1.1, 0.25, 0.21, 0.4)
      D2.ell(g, 0.12, 1.12, 0.25, 0.21, -0.4)
      g.fillStyle = ink('#d06a5a')
      D2.ell(g, -0.06, 1.24, 0.27, 0.21)
      g.fillStyle = ink(INK, 'print')
      D2.ell(g, -0.05, 1.12, 0.09, 0.08)
      g.fillStyle = ink(LIGHT, 'print')
      for (let i = 0; i < 5; i += 1) D2.ell(g, -0.05 + Math.cos(i * 1.26) * 0.12, 1.12 + Math.sin(i * 1.26) * 0.11, 0.025, 0.025)
    },
    { w: 1.1, h: 1.5, name: 'somi poppy' },
  )
}

export interface SomiFigure {
  /** The figure's fold line: put it on the cover's outer face, its +y along the face's normal. */
  readonly root: THREE.Group
  apply(cover: { phase: CoverPhase; stir: CoverStir; pressed: boolean }, reducedMotion: boolean): void
  /** `coverAngle`: how far the cover stands open, in degrees (Somi only stands while it is shut). */
  tick(dt: number, t: number, coverAngle: number): void
  dispose(): void
}

const PROP_Z = 0.15
const WING_TURN = 0.75
/** How far above its fold line the wing is drawn. */
const WING_LIFT = 0.08
const collapse = (z: number, k: number) => Math.sign(z) * (0.07 + (Math.abs(z) - 0.07) * k)

/**
 * Somi as a pop-up standing up from the cover: asleep on its feet, breathing, wings stirring. When the book stirs the
 * wings flutter; pressed, Somi leans in, wings beating; as the cover lifts Somi folds back flat onto it (a cover print
 * lying face up) and stands again when the book is shut. The god of sleep never opens its eyes.
 */
export function createSomi(kit: Kit, height: number): SomiFigure {
  const root = new THREE.Group()
  root.name = 'somi'
  const lean = new THREE.Group()
  root.add(lean)
  const breathing = new THREE.Group()
  breathing.scale.setScalar(height / DRAWN_H)
  lean.add(breathing)
  const inner = new THREE.Group()
  breathing.add(inner)

  const body = tCardOf(kit, bodyPiece(), { depth: 0.6, res: 1.8 })
  inner.add(body)

  const wingPrint = wingPiece()
  const wings = [1, -1].map((side) => {
    const pivot = new THREE.Group()
    pivot.position.set(side * 0.9, 3.66, -0.04)
    pivot.scale.x = side
    const card = cardOf(kit, wingPrint, { res: 2.2 })
    // the wing's root (its drawing's left end) at the temple
    card.position.set(0.5, -WING_LIFT, 0)
    pivot.add(card)
    inner.add(pivot)
    return { pivot, side }
  })

  const poppy = cardOf(kit, poppyPiece(), { res: 2 })
  poppy.position.set(-0.26, 1.58, PROP_Z)
  inner.add(poppy)

  const stand = new FlapSpring({ p: 1, size: 0.5 })
  let phase: CoverPhase = 'closed'
  let stir: CoverStir = null
  let pressed = false
  let reduced = false
  let leanAmount = 0
  let beat = 0

  /** Everything off the body's plane closes in on it as Somi lies down, so nothing pokes into the cover. */
  const fold = (k: number) => {
    root.rotation.x = -(Math.PI / 2 - 0.02) * (1 - k)
    body.userData.follow?.(k)
    for (const wing of wings) wing.pivot.rotation.y = wing.side * WING_TURN * k
    poppy.position.z = collapse(PROP_Z, k)
  }
  fold(1)

  return {
    root,
    apply(cover, reducedMotion) {
      phase = cover.phase
      stir = cover.stir
      pressed = cover.pressed
      reduced = reducedMotion
    },
    tick(dt, t, coverAngle) {
      const standGoal = phase === 'closed' && coverAngle < 22 ? 1 : 0
      if (reduced) stand.reset(standGoal)
      else {
        stand.set(standGoal)
        stand.step(dt)
      }
      // asleep through it all: leaning in under the reader's finger, stirring a little with the book
      const leanGoal = pressed ? 1 : stir ? 0.3 : 0
      leanAmount = reduced ? leanGoal : leanAmount + (leanGoal - leanAmount) * Math.min(1, dt * 5)
      lean.rotation.x = 0.1 * leanAmount
      fold(Math.max(0, stand.p))
      if (reduced) return
      // the wings stir with each breath, flutter when the book stirs, and beat while Somi is about to carry the reader in
      beat += dt * (pressed ? 9 : stir ? 5 : 1.4)
      const flap = (pressed ? 0.3 : stir ? 0.16 : 0.07) * Math.sin(beat)
      for (const wing of wings) wing.pivot.rotation.z = wing.side * flap
      const b = breathAt(t)
      inner.scale.set(1 + 0.012 * b, 1 + 0.024 * b, 1)
    },
    dispose() {},
  }
}
