import * as THREE from 'three'
import type { AppStatus } from '../../../../types/somi'
import { drawnPiece, draw2 as D2 } from '../../../../vendor/papercraft/paperkit-2d.js'
import type { Kit } from '../../types'
import { cardOf, tCardOf, type AnimalModel, type Piece } from '../scenes/kit'

/** An eye the lid closes over, in the body drawing's units (x across from the middle, y up from the feet). */
export interface Eye {
  readonly x: number
  readonly y: number
  readonly r: number
}

export interface SleeperSpec {
  /** The whole animal as one cut silhouette, feet (or perch) on y = 0, centred on x = 0. */
  readonly body: Piece
  /** Size of the side card behind the body, as a share of the body (0 for none). */
  readonly depth?: number
  readonly eyes: readonly Eye[]
  /** The lid's colour (the coat around the eyes) and its lash line. */
  readonly lid: string
  readonly lash: string
  /** Props on their own cards: an umbrella, a stone, a branch. z < 0 stands behind the body. */
  readonly props?: ReadonlyArray<{ readonly piece: Piece; readonly x: number; readonly z: number; readonly y?: number }>
  /** A blanket hinged low on the body: down while awake, folded up over the sleeper once the music plays. */
  readonly blanket?: { readonly piece: Piece; readonly x: number; readonly y: number }
  /** How much the sleeper swells with each breath (share of its height). */
  readonly breath?: number
}

/** How far the eyes stand open: half awake while nothing plays, closed once the music carries the sleeper off. */
export function eyeOpenness(status: AppStatus): number {
  switch (status) {
    case 'idle':
      return 0.55
    case 'loading':
      return 0.3
    default:
      return 0
  }
}

/** The breath guide's pace (audio/breath.ts): 4 s in, 6 s out. 0 empty .. 1 full. */
export function breathAt(t: number): number {
  const phase = t % 10
  const s = phase < 4 ? phase / 4 : 1 - (phase - 4) / 6
  return s * s * (3 - 2 * s)
}

const LID_Z = 0.1
const BLANKET_Z = 0.16
/** A layer's offset from the body, closed in as the card folds flat (just clear of the body's faces at 0). */
const collapse = (z: number, k: number) => Math.sign(z) * (0.07 + (Math.abs(z) - 0.07) * k)

/** An eyelid: a disc of the coat hanging from its top edge, its lash line printed along the bottom (the owl lamp uses it too). */
export function lidPiece(r: number, coat: string, lash: string): Piece {
  // a disc hanging from its top edge, its lash line printed along the bottom
  return drawnPiece(
    (g, ink) => {
      g.fillStyle = ink(coat)
      D2.ell(g, 0, r * 1.04, r * 1.08, r * 1.04)
      g.strokeStyle = ink(lash, 'print')
      g.fillStyle = ink(lash, 'print')
      g.beginPath()
      g.ellipse(0, r * 0.9, r * 0.82, r * 0.62, 0, Math.PI * 1.05, Math.PI * 1.95, false)
      g.ellipse(0, r * 0.9, r * 0.82, r * 0.5, 0, Math.PI * 1.95, Math.PI * 1.05, true)
      g.fill()
    },
    { w: r * 2.4, h: r * 2.3, res: 240, finish: false },
  )
}

/** A sleeping animal built from its spec: the T-card body, closing lids, a breath from the feet, a blanket. */
export function sleeper(kit: Kit, spec: SleeperSpec): AnimalModel {
  const root = new THREE.Group()
  const breathing = new THREE.Group()
  root.add(breathing)
  const body = spec.depth === 0 ? cardOf(kit, spec.body, { res: 1.4 }) : tCardOf(kit, spec.body, { depth: spec.depth, res: 1.4 })
  breathing.add(body)
  const pickables: THREE.Object3D[] = [body]

  const lids = spec.eyes.map((eye) => {
    const pivot = new THREE.Group()
    pivot.position.set(eye.x, eye.y + eye.r * 1.04, LID_Z)
    const lid = cardOf(kit, lidPiece(eye.r, spec.lid, spec.lash), { res: 2 })
    lid.position.y = -eye.r * 2.08
    lid.scale.z = 0.5
    pivot.add(lid)
    breathing.add(pivot)
    return pivot
  })

  const props = (spec.props ?? []).map((prop) => {
    const card = cardOf(kit, prop.piece)
    card.position.set(prop.x, prop.y ?? 0, prop.z)
    root.add(card)
    pickables.push(card)
    return { card, z: prop.z }
  })

  let blanketPivot: THREE.Group | null = null
  if (spec.blanket) {
    blanketPivot = new THREE.Group()
    blanketPivot.position.set(spec.blanket.x, spec.blanket.y, BLANKET_Z)
    blanketPivot.add(cardOf(kit, spec.blanket.piece))
    breathing.add(blanketPivot)
  }

  let openGoal = 0.55
  let open = 0.55
  let tucked = 0
  let tuckGoal = 0
  let still = false
  // how far the sleeper's own fold stands (1 upright): folded face down on its page, everything in front of or
  // behind the body closes in on it, so nothing pokes through the page or up through the shut cover
  let fold = 1
  const amount = spec.breath ?? 0.025

  const place = () => {
    for (const lid of lids) {
      lid.scale.y = Math.max(0.02, 1 - open)
      lid.position.z = collapse(LID_Z, fold)
    }
    if (blanketPivot) {
      blanketPivot.position.z = collapse(BLANKET_Z, fold)
      blanketPivot.rotation.x = (Math.PI / 2 - 0.05) * (1 - tucked) * fold
    }
    for (const prop of props) prop.card.position.z = collapse(prop.z, fold)
  }
  place()
  root.userData.follow = (k: number) => {
    fold = k
    place()
  }

  return {
    root,
    pickables,
    apply(status, reducedMotion) {
      openGoal = eyeOpenness(status)
      tuckGoal = status === 'idle' || status === 'loading' ? 0 : 1
      still = reducedMotion
      if (reducedMotion) {
        open = openGoal
        tucked = tuckGoal
        breathing.scale.set(1, 1, 1)
      }
      place()
    },
    tick(dt, t) {
      // lids drift shut slowly, like falling asleep; they blink open faster
      open += (openGoal - open) * Math.min(1, dt * (openGoal > open ? 4 : 0.9))
      tucked += (tuckGoal - tucked) * Math.min(1, dt * 1.6)
      place()
      if (!still) {
        const b = breathAt(t)
        breathing.scale.set(1 + amount * 0.5 * b, 1 + amount * b, 1)
      }
    },
    dispose() {},
  }
}
