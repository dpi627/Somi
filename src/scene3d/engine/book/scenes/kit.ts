// The scene toolkit: printed cards, printed page sheets, and the assembly of a spread from its layer plan.
import * as THREE from 'three'
import type { AppStatus, TrackId } from '../../../../types/somi'
import { printCard, shape, type Outline, type Paint } from '../../../../vendor/papercraft/paperkit-2d.js'
import { crossCard, makeCard, paperMaterial } from '../../../../vendor/papercraft/paperkit-3d.js'
import type { WorldState } from '../../../contract'
import { PAGE, SCENE_LAYOUTS } from '../../../scenes/layouts'
import { disposeTree, type Kit } from '../../types'
import { CARD_FLAT, cardFold, type SceneCards } from '../sceneCards'

/** A cut outline, its print, and the pockets cut through it (scenes/cut.ts). */
export type Piece = readonly [Outline, Paint, (readonly Outline[])?]

let seedCounter = 1

/** A printed card standing in its XY plane, facing +z, its fold line on the x axis. */
export function cardOf(kit: Kit, piece: Piece, options: { res?: number; seed?: number; glowColor?: string; glow?: number } = {}) {
  const card = makeCard(piece[0], {
    paint: piece[1],
    paper: kit.paper,
    seed: options.seed ?? seedCounter++,
    thickness: 0.08,
    edgeWidth: 0.06,
    pxPerUnit: 40 * (options.res ?? 1),
    effects: 1,
    ...(piece[2]?.length ? { holes: piece[2].map((hole) => [...hole]) } : {}),
    ...(options.glowColor ? { glowColor: options.glowColor } : {}),
    ...(options.glow !== undefined ? { glow: options.glow } : {}),
  })
  if (piece[2]?.length) seeThroughHoles(card)
  return card
}

/**
 * The prints erase a card's holes; the cut itself can miss one (the triangulation gives up on a pinched pocket).
 * Discarding the erased print keeps every hole see-through either way, and the shadow passes through it too.
 */
function seeThroughHoles(card: THREE.Mesh) {
  const materials = card.material as THREE.MeshLambertMaterial[]
  for (const face of [materials[0], materials[2]]) {
    if (!face) continue
    face.alphaTest = 0.5
    face.needsUpdate = true
  }
  card.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: materials[0].map, alphaTest: 0.5 })
}

/**
 * A T-card: the full front silhouette, and behind it a smaller copy turned 90° (only its back half), so the piece has
 * depth from the side yet folds flat with its page (the second plane swings flat as the fold closes).
 */
export function tCardOf(kit: Kit, piece: Piece, options: { depth?: number; res?: number } = {}) {
  return crossCard(piece[0], {
    paint: piece[1],
    paper: kit.paper,
    seed: seedCounter++,
    thickness: 0.08,
    edgeWidth: 0.06,
    pxPerUnit: 40 * (options.res ?? 1),
    effects: 1,
    halves: 'back',
    second: { scale: options.depth ?? 0.72 },
  })
}

/** A whole page printed edge to edge (the ground of the lower page, the sky inside the cover). y = 0 is the edge
 *  nearest the reader on the ground, the bottom of the sky; y = h is the spine on the ground, the top of the sky. */
export function printedSheet(kit: Kit, w: number, h: number, paint: Paint, ppu = 60): THREE.MeshLambertMaterial {
  const print = printCard(shape.rect(w, h), { pxPerUnit: ppu, sheet: kit.paper.sheet, seed: seedCounter++, paint })
  const map = new THREE.CanvasTexture(print.canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = kit.renderer.capabilities.getMaxAnisotropy()
  return paperMaterial({ map })
}

/** A sleeping animal: a few cards on one root, feet at y = 0, facing +z. */
export interface AnimalModel {
  readonly root: THREE.Group
  /** The cards a press can land on (proxies included). */
  readonly pickables: readonly THREE.Object3D[]
  apply(status: AppStatus, reducedMotion: boolean): void
  tick(dt: number, t: number): void
  dispose(): void
}

export interface LayerCard {
  readonly object: THREE.Object3D
  readonly x?: number
  /** Offset from the fold line: a few hundredths stack several cards on one fold. */
  readonly dz?: number
}

export interface SceneSpec {
  readonly id: TrackId
  readonly sky: Paint
  readonly ground: Paint
  /** Cards by layer key of scenes/layouts.ts; the sleeper layer takes the animal. */
  readonly layers: Readonly<Record<string, readonly LayerCard[]>>
  readonly animal: AnimalModel
  /** Things that move on their own: drifting fireflies, rain, a lantern. Called every frame. */
  readonly life?: { readonly root: THREE.Object3D; tick(dt: number, t: number, state: WorldState, open: number): void; dispose(): void }
}

const follow = (root: THREE.Object3D, p: number) => {
  root.traverse((node) => (node.userData.follow as ((p: number) => void) | undefined)?.(p))
}

/** Puts a spread together on its layer plan: one fold per layer, back to front, the animal on the sleeper's fold. */
export function assembleScene(spec: SceneSpec, ground: THREE.Material, sky: THREE.Material): SceneCards {
  const layout = SCENE_LAYOUTS[spec.id]
  const group = new THREE.Group()
  group.name = `scene:${spec.id}`
  const pivots: THREE.Group[] = []
  layout.layers.forEach((layer, i) => {
    const pivot = new THREE.Group()
    // stacked a hair apart, so folded cards never fight for the same depth
    pivot.position.set(0, 0.012 * (i + 1), layer.hingeZ)
    pivot.name = layer.key
    if (layer.key === 'sleeper') {
      spec.animal.root.position.x = layout.animal.x
      spec.animal.root.scale.setScalar(layout.animal.scale)
      // a press anywhere on the sleeper or its props finds the record (pick walks up to this)
      spec.animal.root.userData.pick = { kind: 'animal', trackId: spec.id }
      pivot.add(spec.animal.root)
    }
    for (const card of spec.layers[layer.key] ?? []) {
      card.object.position.x = card.x ?? 0
      card.object.position.z = card.dz ?? 0
      pivot.add(card.object)
    }
    group.add(pivot)
    pivots.push(pivot)
  })
  if (spec.life) group.add(spec.life.root)

  let open = 0
  let status: AppStatus | null = null
  let reduced: boolean | null = null
  return {
    id: spec.id,
    group,
    ground,
    sky,
    pickables: spec.animal.pickables,
    animal: spec.animal.root,
    setFold(p) {
      open = p
      pivots.forEach((pivot, i) => {
        const k = cardFold(p, i, pivots.length)
        pivot.rotation.x = CARD_FLAT * (1 - k)
        follow(pivot, k)
      })
    },
    tick(dt, t, state) {
      if (state.status !== status || state.reducedMotion !== reduced) {
        status = state.status
        reduced = state.reducedMotion
        spec.animal.apply(status, reduced)
      }
      spec.animal.tick(dt, t)
      spec.life?.tick(dt, t, state, open)
    },
    dispose() {
      spec.animal.dispose()
      spec.life?.dispose()
      disposeTree(group)
      ground.dispose()
      sky.dispose()
    },
  }
}

export { PAGE }
