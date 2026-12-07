import * as THREE from 'three'
import { TRACKS } from '../../../data/tracks'
import type { TrackId } from '../../../types/somi'
import type { Outline } from '../../../vendor/papercraft/paperkit-2d.js'
import type { HotspotId, RecordDragState, WorldState } from '../../contract'
import type { DeskLayout } from '../deskLayout'
import { boxCorners, type HotspotHull, type Kit, type Part } from '../types'
import { kraft, sleeveArt, vinyl } from './deskArt'
import { boxFootprint, lyingCard, paperBox, rect, standingCard } from './deskKit'
import { RECORD, createRecordModel } from './record'

const SLEEVE = 3.3
const STEP = 2.05
const CRATE = { w: STEP * (TRACKS.length - 1) + SLEEVE + 0.8, d: 3.4, h: 1.3 }
/** How far the chosen sleeve stands up out of the crate. */
const RAISED = 1.1
/** A record carried by the pointer rides this high over the desk, tipped toward the reader so its label shows. */
const CARRY = { y: 3.2, tilt: 0.45 }
/** Carried, the record is sleeve-sized; over the platter it grows toward the platter's own size. */
const CARRY_SCALE = { near: 0.5, over: 0.92 }

/**
 * The top of a record peeking out of its sleeve: the cap of a disc of radius r cut off by a chord, `rise` above the
 * sleeve's top plus 0.35 tucked behind it. The cap's chord lies on y = 0; the disc's centre is `chord` below it.
 */
function peekOutline(r: number, rise: number): { pts: Outline; r: number; chord: number } {
  const pts: Outline = []
  const chord = r - rise - 0.35
  const half = Math.acos(chord / r)
  for (let i = 0; i <= 16; i += 1) {
    const a = Math.PI / 2 + half - (i / 16) * half * 2
    pts.push([Math.cos(a) * r, Math.sin(a) * r - chord])
  }
  return { pts, r, chord }
}

/**
 * A kraft-paper crate of the five records, their sleeves fanned side by side so each shows a thumb's width; a disc
 * peeks out of every sleeve. The chosen sleeve stands raised. Lifted by the pointer, a record slides out of its
 * sleeve and rides under the finger through the room; let go anywhere but the platter, it slips back.
 */
export function createRecordCrate(kit: Kit): Part {
  const root = new THREE.Group()
  root.name = 'record-crate'
  root.add(paperBox(kit, boxFootprint(CRATE.w, CRATE.d), CRATE.h, {
    wall: [kraft(1, { hole: true }), kraft(2, { straps: false }), kraft(3), kraft(4, { straps: false })],
  }, { ppu: 36 }))
  const floor = lyingCard(kit, rect(CRATE.w - 0.2, CRATE.d - 0.2), kraft(5, { base: '#6e5236', straps: false }), { ppu: 16, edge: 0 })
  floor.position.y = 0.01
  root.add(floor)

  const peek = peekOutline(SLEEVE / 2 - 0.1, 0.45)
  const sleeves = new Map<TrackId, THREE.Group>()
  const discs = new Map<TrackId, THREE.Object3D>()
  const hulls: Array<readonly [HotspotId, HotspotHull]> = []
  TRACKS.forEach((track, i) => {
    const holder = new THREE.Group()
    holder.position.set(-((TRACKS.length - 1) * STEP) / 2 + i * STEP, 0.35, -0.6 + i * 0.28)
    holder.rotation.x = -0.2
    const sleeve = standingCard(kit, rect(SLEEVE, SLEEVE).map(([x, y]) => [x, y + SLEEVE / 2]), sleeveArt(track.id, track.palette, SLEEVE), { ppu: 48 })
    holder.add(sleeve)
    const disc = standingCard(kit, peek.pts, vinyl(peek.r, 0.5, -peek.chord), { ppu: 48, edge: 0.02 })
    // its chord hidden behind the sleeve, its cap standing `rise` above the sleeve's top
    disc.position.set(0, SLEEVE - 0.35, -0.06)
    holder.add(disc)
    root.add(holder)
    sleeves.set(track.id, holder)
    discs.set(track.id, disc)
    hulls.push([`sleeve:${track.id}`, { object: sleeve, points: boxCorners(-SLEEVE / 2, 0, -0.05, SLEEVE / 2, SLEEVE, 0.05, THREE.Vector3) }])
  })

  // ---- the record the pointer carries (in the room's own space, so it can leave the crate) ----
  const carried = createRecordModel(kit)
  const carrier = new THREE.Group()
  carrier.name = 'carried-record'
  carrier.visible = false
  carried.root.position.set(0, -RECORD.thickness / 2, 0)
  carrier.add(carried.root)
  kit.scene.add(carrier)

  const raycaster = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -CARRY.y)
  const goal = new THREE.Vector3()
  const home = new THREE.Vector3()
  /** Where the pointer's ray meets the carrying height, in the room. */
  const pointerAt = (drag: RecordDragState, out: THREE.Vector3) => {
    const rect = kit.renderer.domElement.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return null
    ndc.set(((drag.clientX - rect.left) / rect.width) * 2 - 1, -((drag.clientY - rect.top) / rect.height) * 2 + 1)
    raycaster.setFromCamera(ndc, kit.camera)
    return raycaster.ray.intersectPlane(plane, out)
  }
  /** The middle of a sleeve's disc, in the room. */
  const homeOf = (id: TrackId, out: THREE.Vector3) => {
    const sleeve = sleeves.get(id)!
    sleeve.updateWorldMatrix(true, false)
    return out.set(0, SLEEVE * 0.55, 0).applyMatrix4(sleeve.matrixWorld)
  }

  const lift = new Map<TrackId, number>()
  let active: TrackId | null = null
  let drag: RecordDragState | null = null
  /** The record out of its sleeve: carried, or on its way back after a drop that missed the platter. */
  let out: { id: TrackId; returning: boolean } | null = null
  let playing: TrackId | null = null
  let reduced = false
  let scale = CARRY_SCALE.near

  const putAway = () => {
    if (out) discs.get(out.id)!.visible = true
    out = null
    carrier.visible = false
  }

  return {
    root,
    place(layout: DeskLayout) {
      root.position.set(layout.crate.x, 0, layout.crate.z)
      root.rotation.y = layout.crate.yaw ?? 0
    },
    apply(state: WorldState) {
      active = state.crate.activeTrackId
      reduced = state.reducedMotion
      playing = state.turntable.trackId
      const next = state.crate.drag
      if (next && next.trackId !== out?.id) {
        putAway()
        out = { id: next.trackId, returning: false }
        discs.get(next.trackId)!.visible = false
        carried.show(next.trackId)
        carrier.visible = true
        carrier.position.copy(homeOf(next.trackId, home))
        scale = CARRY_SCALE.near * 0.9
      } else if (!next && out && !out.returning) {
        // dropped on the platter, it is the record there now; anywhere else it slips back into its sleeve
        if (drag?.overPlatter || playing === out.id) putAway()
        else out.returning = true
      }
      drag = next
    },
    tick(dt: number) {
      for (const [id, holder] of sleeves) {
        const want = id === active || id === out?.id ? RAISED : 0
        const now = lift.get(id) ?? 0
        const next = reduced ? want : now + (want - now) * Math.min(1, dt * 8)
        lift.set(id, next)
        holder.position.y = 0.35 + next
      }
      if (!out) return
      if (out.returning) {
        homeOf(out.id, goal)
        carrier.position.lerp(goal, reduced ? 1 : Math.min(1, dt * 10))
        scale += (CARRY_SCALE.near * 0.9 - scale) * Math.min(1, dt * 10)
        carrier.rotation.x = -0.2
        carrier.scale.setScalar(scale)
        if (reduced || carrier.position.distanceTo(goal) < 0.08) putAway()
        return
      }
      if (drag && pointerAt(drag, goal)) carrier.position.lerp(goal, reduced ? 1 : Math.min(1, dt * 18))
      const scaleGoal = drag?.overPlatter ? CARRY_SCALE.over : CARRY_SCALE.near
      scale = reduced ? scaleGoal : scale + (scaleGoal - scale) * Math.min(1, dt * 10)
      carrier.scale.setScalar(scale)
      carrier.rotation.x = CARRY.tilt
    },
    // the carrier lives in the scene, so the world's disposeTree(scene) frees it with everything else
    hulls: () => hulls,
  }
}
