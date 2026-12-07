import type * as THREE from 'three'
import type { PaperTextures } from '../../vendor/papercraft/paperkit-3d.js'
import type { HotspotId, WorldState } from '../contract'
import type { DeskLayout } from './deskLayout'

/** What every part is built with. */
export interface Kit {
  readonly renderer: THREE.WebGLRenderer
  readonly scene: THREE.Scene
  readonly paper: PaperTextures
  /** The desk camera (parts that follow the pointer through the room unproject with it). */
  readonly camera: THREE.PerspectiveCamera
}

/** The points whose screen bounds become a hotspot, in `object`'s local space. */
export interface HotspotHull {
  readonly object: THREE.Object3D
  readonly points: readonly THREE.Vector3[]
  /** World units taken off the hull's camera distance when hotspots are stacked: a small thing lying in front of a big
   *  one (the ribbon before the book, whose near corner is closer to the lens) still takes the tap. */
  readonly nearer?: number
}

/**
 * One object of the desk world (the book, the turntable, the coil...). The world calls `place` when the desk layout
 * changes, `apply` on every new WorldState, `tick` every frame, and reads `hulls` after the camera has moved.
 */
export interface Part {
  readonly root: THREE.Object3D
  place?(layout: DeskLayout): void
  apply?(state: WorldState, prev: WorldState | null): void
  tick?(dt: number, t: number): void
  hulls?(state: WorldState): Iterable<readonly [HotspotId, HotspotHull]>
  /** Meshes `pick` can hit; each carries `userData.pick`. */
  readonly pickables?: readonly THREE.Object3D[]
  dispose?(): void
}

/** The eight corners of a box, for hulls. */
export function boxCorners(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, V: typeof THREE.Vector3) {
  const out: THREE.Vector3[] = []
  for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) out.push(new V(x, y, z))
  return out
}

/** Points around a circle in the XZ plane at height y, for round things seen at a slant. */
export function ringPoints(cx: number, y: number, cz: number, r: number, V: typeof THREE.Vector3, n = 16) {
  const out: THREE.Vector3[] = []
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2
    out.push(new V(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r))
  }
  return out
}

/** Free a subtree's geometries, materials and their textures. */
export function disposeTree(root: THREE.Object3D) {
  root.traverse((node) => {
    const mesh = node as THREE.Mesh
    mesh.geometry?.dispose()
    mesh.customDepthMaterial?.dispose()
    const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : []
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value && typeof value === 'object' && 'isTexture' in value) (value as THREE.Texture).dispose()
      }
      material.dispose()
    }
  })
}
