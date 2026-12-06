import type * as THREE from 'three'
import type { TrackId } from '../../../types/somi'
import type { WorldState } from '../../contract'

/**
 * The pieces of one spread: the cards that stand on its lower page, the print of its ground (the lower page) and of its
 * sky (the page leaning back). The book decides which page surface the cards ride and how far the spread is open.
 */
export interface SceneCards {
  readonly id: TrackId
  /** The hinged cards on a page surface: fold lines along x at their depth from the spine (z = 0), page top at y = 0. */
  readonly group: THREE.Group
  readonly ground: THREE.Material
  readonly sky: THREE.Material
  /** What `pick` can hit; each carries `userData.pick`. */
  readonly pickables: readonly THREE.Object3D[]
  /** The sleeper's root, for the dev checks (silhouette, clipping cards). */
  readonly animal?: THREE.Object3D
  /** 0: every card folded flat toward the page's free edge; 1: all standing. Back cards rise first. */
  setFold(p: number): void
  tick(dt: number, t: number, state: WorldState): void
  dispose(): void
}

/** Back-to-front stagger: the far cards are already up when the near ones leave the page. */
export const FOLD_STAGGER = 0.3

const smootherstep = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * t * (t * (t * 6 - 15) + 10)
}

/** How far card `i` of `n` (0 = furthest back) stands when the spread is open `p` of the way. */
export function cardFold(p: number, i: number, n: number): number {
  const s = n > 1 ? (FOLD_STAGGER * i) / (n - 1) : 0
  return smootherstep(p * (1 + FOLD_STAGGER) - s)
}

/** A card folded toward the reader lies along +z: this is its pivot's rotation.x when flat. */
export const CARD_FLAT = Math.PI / 2 - 0.015
