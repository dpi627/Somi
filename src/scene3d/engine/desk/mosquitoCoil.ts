import * as THREE from 'three'
import type { HotspotId, WorldState } from '../../contract'
import type { DeskLayout } from '../deskLayout'
import { asShadowed, greyCylinder, greyMaterial } from '../greybox'
import { ringPoints, type HotspotHull, type Kit, type Part } from '../types'

const R = 2.3
const TURNS = 3.2

/**
 * The sleep timer as a green mosquito coil on a tin stand (greybox: the stand and the spiral; the ember, ash and smoke
 * come with the coil pass). How much of it has burnt says how long is left.
 */
export function createMosquitoCoil(kit: Kit): Part {
  const root = new THREE.Group()
  root.name = 'mosquito-coil'
  const stand = greyCylinder(kit, R + 0.25, 0.22, '#9aa3a8', 48)
  root.add(stand)

  const points: THREE.Vector3[] = []
  const n = 220
  for (let i = 0; i <= n; i += 1) {
    const t = i / n
    const a = t * TURNS * Math.PI * 2
    const r = 0.35 + t * (R - 0.45)
    points.push(new THREE.Vector3(Math.cos(a) * r, 0.42, Math.sin(a) * r))
  }
  const coil = asShadowed(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 400, 0.16, 6), greyMaterial(kit, '#5f7a46')))
  root.add(coil)

  const hull: HotspotHull = { object: root, points: [...ringPoints(0, 0, 0, R + 0.25, THREE.Vector3), ...ringPoints(0, 0.7, 0, R + 0.25, THREE.Vector3)] }

  return {
    root,
    place(layout: DeskLayout) {
      root.position.set(layout.coil.x, 0, layout.coil.z)
    },
    apply(state: WorldState) {
      // greybox: the burnt share greys the coil
      ;(coil.material as THREE.MeshLambertMaterial).color.set(state.coil.burnFraction >= 1 ? '#a8a49a' : '#5f7a46')
    },
    *hulls(): Iterable<readonly [HotspotId, HotspotHull]> {
      yield ['coil', hull]
    },
  }
}
