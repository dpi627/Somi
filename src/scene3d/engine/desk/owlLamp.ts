import * as THREE from 'three'
import type { HotspotId, WorldState } from '../../contract'
import type { DeskLayout } from '../deskLayout'
import { greyBox, greyCylinder, greyLump, greyMaterial } from '../greybox'
import { CEDAR_DARK, LIGHT } from '../palette'
import { boxCorners, type HotspotHull, type Kit, type Part } from '../types'

/**
 * A collared scops owl on a paper night-light, the way to the about sheet (greybox: base, body, two amber eyes). Its
 * lamp is the warm light of the desk; in Zen Mode it goes out and the owl dozes.
 */
export function createOwlLamp(kit: Kit, light: THREE.PointLight): Part {
  const root = new THREE.Group()
  root.name = 'owl-lamp'
  const base = greyCylinder(kit, 1.5, 0.6, CEDAR_DARK)
  root.add(base)
  const body = greyLump(kit, 1.35, 1.75, 1.2, '#c79a62')
  body.position.y = 0.6
  root.add(body)
  const eyeMaterial = greyMaterial(kit, LIGHT, LIGHT, 0.9)
  const eyes: THREE.Mesh[] = []
  for (const side of [-1, 1]) {
    const eye = greyBox(kit, 0.55, 0.55, 0.1, LIGHT)
    eye.material = eyeMaterial
    eye.position.set(side * 0.5, 2.7, 1.12)
    root.add(eye)
    eyes.push(eye)
  }
  root.add(light)
  light.position.set(0, 3.6, 1.4)

  const hull: HotspotHull = { object: root, points: boxCorners(-1.6, 0, -1.5, 1.6, 4.3, 1.5, THREE.Vector3) }
  let awake = true

  return {
    root,
    place(layout: DeskLayout) {
      root.position.set(layout.owl.x, 0, layout.owl.z)
      root.rotation.y = layout.owl.yaw ?? 0
    },
    apply(state: WorldState) {
      awake = state.lamp.on
      eyeMaterial.emissiveIntensity = awake ? 0.9 : 0
      for (const eye of eyes) eye.scale.y = awake ? 1 : 0.15
    },
    *hulls(): Iterable<readonly [HotspotId, HotspotHull]> {
      yield ['owl', hull]
    },
    dispose() {
      eyeMaterial.dispose()
    },
  }
}
