import * as THREE from 'three'
import { TRACKS } from '../../../data/tracks'
import { knobAngle } from '../../../hooks/useRotaryKnob'
import type { HotspotId, WorldState } from '../../contract'
import type { DeskLayout } from '../deskLayout'
import { greyBox, greyCylinder, greyMaterial } from '../greybox'
import { CEDAR, CORE } from '../palette'
import { boxCorners, ringPoints, type HotspotHull, type Kit, type Part } from '../types'

const PLINTH = { w: 10, h: 1.4, d: 8 }
const PLATTER = { x: -1.2, z: 0, r: 3.5 }
/** 33⅓ turns a minute. */
const SPIN = (33.333 / 60) * Math.PI * 2

/**
 * The cypress-wood turntable (greybox: a plinth, a platter with the record and its label, a tonearm on its post, the
 * volume knob and the mute key). The arm swings to `armDeg`; the record turns while the music plays.
 */
export function createTurntable(kit: Kit): Part {
  const root = new THREE.Group()
  root.name = 'turntable'
  const plinth = greyBox(kit, PLINTH.w, PLINTH.h, PLINTH.d, CEDAR)
  root.add(plinth)

  const platter = new THREE.Group()
  platter.position.set(PLATTER.x, PLINTH.h, PLATTER.z)
  const mat = greyCylinder(kit, PLATTER.r, 0.3, '#a9a59a', 64)
  platter.add(mat)
  const record = greyCylinder(kit, PLATTER.r - 0.2, 0.08, '#2c2834', 64)
  record.position.y = 0.3
  platter.add(record)
  const label = greyCylinder(kit, 1.1, 0.1, '#d8b47a', 40)
  label.position.y = 0.32
  platter.add(label)
  // a notch on the label, so the turning reads
  const notch = greyBox(kit, 0.25, 0.04, 0.9, CORE)
  notch.position.set(0, 0.42, 0.5)
  platter.add(notch)
  root.add(platter)

  const armPost = new THREE.Group()
  armPost.position.set(3.6, PLINTH.h, -2.8)
  const post = greyCylinder(kit, 0.45, 0.9, '#c9c2b0')
  armPost.add(post)
  const arm = greyBox(kit, 0.22, 0.18, 6.1, '#d9d2c0')
  arm.position.set(0, 0.8, 3.05)
  armPost.add(arm)
  root.add(armPost)

  const knob = greyCylinder(kit, 0.85, 0.6, '#e6d0a0')
  knob.position.set(3.6, PLINTH.h, 2.4)
  const tick = greyBox(kit, 0.16, 0.05, 0.6, '#2b1d17')
  tick.position.set(0, 0.6, 0.45)
  knob.add(tick)
  root.add(knob)

  const mute = greyBox(kit, 1.3, 0.3, 0.9, '#cdb687')
  mute.position.set(1.4, PLINTH.h, 3.1)
  root.add(mute)

  const labelMaterial = label.material as THREE.MeshLambertMaterial
  const platterMaterial = mat.material as THREE.MeshLambertMaterial
  const glowMaterial = greyMaterial(kit, '#a9a59a', '#f2b55e', 0.35)

  let armDeg = 0
  let armTarget = 0
  let spinning = false
  let spinSpeed = 0
  let reduced = false

  const platterHull: HotspotHull = { object: root, points: ringPoints(PLATTER.x, PLINTH.h + 0.4, PLATTER.z, PLATTER.r, THREE.Vector3) }
  const knobHull: HotspotHull = { object: knob, points: [...ringPoints(0, 0, 0, 0.85, THREE.Vector3, 8), ...ringPoints(0, 0.6, 0, 0.85, THREE.Vector3, 8)] }
  const muteHull: HotspotHull = { object: mute, points: boxCorners(-0.65, 0, -0.45, 0.65, 0.3, 0.45, THREE.Vector3) }

  return {
    root,
    place(layout: DeskLayout) {
      root.position.set(layout.turntable.x, 0, layout.turntable.z)
      root.rotation.y = layout.turntable.yaw ?? 0
    },
    apply(state: WorldState) {
      const t = state.turntable
      armTarget = t.armDeg
      spinning = t.spinning
      reduced = state.reducedMotion
      if (reduced) armDeg = armTarget
      labelMaterial.color.set(TRACKS.find((track) => track.id === t.trackId)?.palette.accent ?? '#d8b47a')
      knob.rotation.y = -THREE.MathUtils.degToRad(knobAngle(t.muted ? 0 : t.volume))
      mute.position.y = PLINTH.h - (t.muted ? 0.15 : 0)
      mat.material = t.dropReady ? glowMaterial : platterMaterial
    },
    tick(dt: number) {
      armDeg += (armTarget - armDeg) * Math.min(1, dt * 3)
      armPost.rotation.y = -THREE.MathUtils.degToRad(armDeg)
      // the platter winds up and runs down like a real motor
      const goal = spinning && !reduced ? SPIN : 0
      spinSpeed += (goal - spinSpeed) * Math.min(1, dt * 1.6)
      platter.rotation.y -= spinSpeed * dt
    },
    *hulls(): Iterable<readonly [HotspotId, HotspotHull]> {
      yield ['platter', platterHull]
      yield ['knob', knobHull]
      yield ['mute', muteHull]
    },
    dispose() {
      glowMaterial.dispose()
    },
  }
}
