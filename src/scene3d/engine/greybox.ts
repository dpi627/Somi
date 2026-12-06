// Stand-in geometry for the first pass of the desk world: paper-lit boxes and cylinders in the right places and sizes,
// so composition, lens and hotspots can be judged before the printed cards replace them (tickets 05-12).
import * as THREE from 'three'
import { paperMaterial } from '../../vendor/papercraft/paperkit-3d.js'
import type { Kit } from './types'

export function greyMaterial(kit: Kit, color: THREE.ColorRepresentation, emissive?: THREE.ColorRepresentation, emissiveIntensity = 1) {
  return paperMaterial({
    color,
    map: kit.paper.map,
    normalMap: kit.paper.normalMap,
    normalScale: 0.5,
    emissive: emissive ?? null,
    emissiveIntensity,
  })
}

function shadowed<T extends THREE.Mesh>(mesh: T): T {
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

/** A box resting on y = 0 (its base centred on the origin). */
export function greyBox(kit: Kit, w: number, h: number, d: number, color: THREE.ColorRepresentation | THREE.Material[]) {
  const geometry = new THREE.BoxGeometry(w, h, d)
  geometry.translate(0, h / 2, 0)
  const material = Array.isArray(color) ? color : greyMaterial(kit, color)
  return shadowed(new THREE.Mesh(geometry, material))
}

/** A cylinder resting on y = 0. */
export function greyCylinder(kit: Kit, r: number, h: number, color: THREE.ColorRepresentation, segments = 40) {
  const geometry = new THREE.CylinderGeometry(r, r, h, segments)
  geometry.translate(0, h / 2, 0)
  return shadowed(new THREE.Mesh(geometry, greyMaterial(kit, color)))
}

/** A rounded lump (a squashed sphere) resting on y = 0. */
export function greyLump(kit: Kit, rx: number, ry: number, rz: number, color: THREE.ColorRepresentation) {
  const geometry = new THREE.SphereGeometry(1, 24, 16)
  geometry.scale(rx, ry, rz)
  geometry.translate(0, ry, 0)
  return shadowed(new THREE.Mesh(geometry, greyMaterial(kit, color)))
}

export function asShadowed<T extends THREE.Mesh>(mesh: T): T {
  return shadowed(mesh)
}
