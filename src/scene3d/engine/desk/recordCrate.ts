import * as THREE from 'three'
import { TRACKS } from '../../../data/tracks'
import type { TrackId } from '../../../types/somi'
import type { HotspotId, WorldState } from '../../contract'
import type { DeskLayout } from '../deskLayout'
import { greyBox, greyMaterial } from '../greybox'
import { boxCorners, type HotspotHull, type Kit, type Part } from '../types'

const SLEEVE = 3.3
const STEP = 2.05
const KRAFT = '#b08a5a'

/**
 * A kraft-paper crate of five record sleeves, fanned side by side so each shows a thumb's width (greybox: a tray and
 * five square sleeves in each record's colours). The chosen one stands raised.
 */
export function createRecordCrate(kit: Kit): Part {
  const root = new THREE.Group()
  root.name = 'record-crate'
  const width = STEP * (TRACKS.length - 1) + SLEEVE + 0.8
  const tray = greyBox(kit, width, 1.3, 3.4, KRAFT)
  root.add(tray)

  const sleeves = new Map<TrackId, THREE.Group>()
  const hulls: Array<readonly [HotspotId, HotspotHull]> = []
  TRACKS.forEach((track, i) => {
    const holder = new THREE.Group()
    holder.position.set(-((TRACKS.length - 1) * STEP) / 2 + i * STEP, 0.35, -0.6 + i * 0.28)
    holder.rotation.x = -0.2
    const face = greyMaterial(kit, track.palette.lead)
    const back = greyMaterial(kit, track.palette.ground)
    const art = greyMaterial(kit, track.palette.accent)
    const sleeve = greyBox(kit, SLEEVE, SLEEVE, 0.1, [back, back, back, back, face, back])
    holder.add(sleeve)
    const disc = greyBox(kit, 1.2, 1.2, 0.02, [art, art, art, art, art, art])
    disc.position.set(0, SLEEVE / 2 - 0.6, 0.06)
    holder.add(disc)
    root.add(holder)
    sleeves.set(track.id, holder)
    hulls.push([`sleeve:${track.id}`, { object: sleeve, points: boxCorners(-SLEEVE / 2, 0, -0.05, SLEEVE / 2, SLEEVE, 0.05, THREE.Vector3) }])
  })

  const lift = new Map<TrackId, number>()
  let active: TrackId | null = null
  let dragging: TrackId | null = null
  let reduced = false

  return {
    root,
    place(layout: DeskLayout) {
      root.position.set(layout.crate.x, 0, layout.crate.z)
      root.rotation.y = layout.crate.yaw ?? 0
    },
    apply(state: WorldState) {
      active = state.crate.activeTrackId
      dragging = state.crate.drag?.trackId ?? null
      reduced = state.reducedMotion
    },
    tick(dt: number) {
      for (const [id, holder] of sleeves) {
        const goal = id === dragging ? 2.2 : id === active ? 1.1 : 0
        const now = lift.get(id) ?? 0
        const next = reduced ? goal : now + (goal - now) * Math.min(1, dt * 8)
        lift.set(id, next)
        holder.position.y = 0.35 + next
      }
    },
    hulls: () => hulls,
  }
}
