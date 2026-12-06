import * as THREE from 'three'
import { fanSpinSeconds } from '../../../bedside/RetroFan'
import type { HotspotId, WorldState } from '../../contract'
import type { DeskLayout } from '../deskLayout'
import { greyBox, greyCylinder } from '../greybox'
import { boxCorners, type HotspotHull, type Kit, type Part } from '../types'

const ENAMEL = '#7fa08a'

/**
 * The soft noise bed as an old enamel desk fan (greybox: base, stem, guard and three blades). The blades turn while a
 * noise bed sounds, a little brisker as it is raised.
 */
export function createRetroFan(kit: Kit): Part {
  const root = new THREE.Group()
  root.name = 'retro-fan'
  const base = greyBox(kit, 3.6, 0.8, 2.6, ENAMEL)
  root.add(base)
  const stem = greyCylinder(kit, 0.28, 3.2, '#cfc8b4')
  stem.position.y = 0.8
  root.add(stem)

  const head = new THREE.Group()
  head.position.set(0, 4.6, 0.2)
  head.rotation.x = -0.12
  const hub = greyCylinder(kit, 0.5, 0.9, ENAMEL)
  hub.rotation.x = Math.PI / 2
  hub.position.z = -0.6
  head.add(hub)
  const guard = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.1, 8, 48), base.material)
  guard.castShadow = true
  head.add(guard)
  const blades = new THREE.Group()
  for (let i = 0; i < 3; i += 1) {
    const blade = greyBox(kit, 0.9, 1.7, 0.06, '#d9d2bf')
    blade.position.y = 0.15
    const arm = new THREE.Group()
    arm.rotation.z = (i / 3) * Math.PI * 2
    arm.add(blade)
    blades.add(arm)
  }
  head.add(blades)
  root.add(head)

  let speed = 0
  let goal = 0
  const hull: HotspotHull = { object: root, points: boxCorners(-2.2, 0, -1.4, 2.2, 6.8, 1.4, THREE.Vector3) }

  return {
    root,
    place(layout: DeskLayout) {
      root.position.set(layout.fan.x, 0, layout.fan.z)
      root.rotation.y = layout.fan.yaw ?? 0
    },
    apply(state: WorldState) {
      goal = state.fan.running && !state.reducedMotion ? (Math.PI * 2) / fanSpinSeconds(state.fan.level) : 0
    },
    tick(dt: number) {
      speed += (goal - speed) * Math.min(1, dt * 1.2)
      blades.rotation.z -= speed * dt
    },
    *hulls(): Iterable<readonly [HotspotId, HotspotHull]> {
      yield ['fan', hull]
    },
  }
}
