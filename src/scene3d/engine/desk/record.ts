import * as THREE from 'three'
import { TRACKS } from '../../../data/tracks'
import type { TrackId } from '../../../types/somi'
import type { Kit } from '../types'
import { hakkaLabel, vinyl } from './deskArt'
import { circle, lyingCard } from './deskKit'

/** A record's size: the vinyl and the floral label at its middle. */
export const RECORD = { radius: 3.3, label: 1.1, thickness: 0.08 } as const

export interface RecordModel {
  /** The record lying flat, centred on the origin, its underside on y = 0. */
  readonly root: THREE.Group
  /** Puts this record's label on the vinyl. */
  show(id: TrackId): void
}

/** A vinyl record with each record's label printed once; `show` picks which label is on it. */
export function createRecordModel(kit: Kit): RecordModel {
  const root = new THREE.Group()
  root.name = 'record'
  root.add(lyingCard(kit, circle(RECORD.radius, 72), vinyl(RECORD.radius, RECORD.label), { ppu: 48, edge: 0.025 }))
  const labels = new Map<TrackId, THREE.Object3D>()
  for (const track of TRACKS) {
    const label = lyingCard(kit, circle(RECORD.label, 40), hakkaLabel(track.id, RECORD.label), { ppu: 130, thickness: 0.02, edge: 0.02 })
    label.position.y = RECORD.thickness
    label.visible = false
    root.add(label)
    labels.set(track.id, label)
  }
  return {
    root,
    show(id) {
      for (const [key, label] of labels) label.visible = key === id
    },
  }
}
