// The shape of each spread, as plain data (no three): which cards stand where on the lower page, where the sleeper
// lies and where its paper tag stands up. The engine builds the cards from this; tests check the stacking rules.
import type { TrackId } from '../../types/somi'

export type AnimalKey = 'bear' | 'frog' | 'dolphin' | 'magpie' | 'pangolin'

export const ANIMAL_KEY: Record<TrackId, AnimalKey> = {
  'cloud-forest': 'bear',
  'firefly-creek': 'frog',
  'moon-tide': 'dolphin',
  'bamboo-rain': 'magpie',
  'starry-paddies': 'pangolin',
}

/** The lower page, in book units: x across (0 at the centre), z from the spine (0) toward the reader. */
export const PAGE = { width: 19, depth: 11.5, backHeight: 11.5 } as const

/** The paper tag that names a pressed sleeper: wide enough for a four-character title read from the desk view. */
export const TAG = { width: 4.4, height: 2.7 } as const

export interface SceneLayer {
  readonly key: string
  /** Distance of the layer's fold line from the spine. Layers further from the spine stand nearer the reader. */
  readonly hingeZ: number
}

export interface SceneLayout {
  /** Back to front: each layer's fold line is nearer the reader than the one before. */
  readonly layers: readonly SceneLayer[]
  /** Where the sleeper stands on the page, and how much bigger than its drawing it is printed. Its height must
   *  still fold flat inside the page: scale × drawn height ≤ PAGE.depth − z. */
  readonly animal: { readonly x: number; readonly z: number; readonly scale: number }
  /** Where the paper tag stands up: beside the sleeper, a little in front, clear of its silhouette and its props.
   *  It folds flat on the page too: z + TAG.height ≤ PAGE.depth − 0.2. */
  readonly tag: { readonly x: number; readonly z: number }
}

export const SCENE_LAYOUTS: Record<TrackId, SceneLayout> = {
  'cloud-forest': {
    layers: [
      { key: 'yushan', hingeZ: 0.5 },
      { key: 'cloud-sea', hingeZ: 1.2 },
      { key: 'ridge-forest', hingeZ: 2.0 },
      { key: 'red-cypress', hingeZ: 3.0 },
      { key: 'sleeper', hingeZ: 5.1 },
      { key: 'foreground', hingeZ: 9.9 },
    ],
    animal: { x: 0.6, z: 5.1, scale: 1.45 },
    tag: { x: 5.9, z: 6.4 },
  },
  'firefly-creek': {
    layers: [
      { key: 'forest', hingeZ: 0.5 },
      { key: 'tung-tree', hingeZ: 1.5 },
      { key: 'creek', hingeZ: 3.0 },
      { key: 'sleeper', hingeZ: 4.9 },
      { key: 'reeds', hingeZ: 9.9 },
    ],
    animal: { x: -0.4, z: 4.9, scale: 1.38 },
    tag: { x: 4.6, z: 6.2 },
  },
  'moon-tide': {
    layers: [
      { key: 'islands', hingeZ: 0.5 },
      { key: 'sea', hingeZ: 1.6 },
      { key: 'weir', hingeZ: 3.0 },
      { key: 'sleeper', hingeZ: 5.1 },
      { key: 'basalt', hingeZ: 9.9 },
    ],
    animal: { x: 0, z: 5.1, scale: 1.4 },
    tag: { x: 5.9, z: 6.4 },
  },
  'bamboo-rain': {
    layers: [
      { key: 'far-grove', hingeZ: 0.5 },
      { key: 'eave-bamboo', hingeZ: 2.2 },
      { key: 'sleeper', hingeZ: 5.4 },
      { key: 'leaves', hingeZ: 9.9 },
    ],
    animal: { x: 0.2, z: 5.4, scale: 1.35 },
    // the umbrella stands on the right: the tag goes left, in front of the house
    tag: { x: -5.4, z: 6.8 },
  },
  'starry-paddies': {
    layers: [
      { key: 'mountains', hingeZ: 0.5 },
      { key: 'farmstead', hingeZ: 1.8 },
      { key: 'paddies', hingeZ: 3.0 },
      { key: 'sleeper', hingeZ: 5.6 },
      { key: 'rice', hingeZ: 9.9 },
    ],
    animal: { x: 0, z: 5.6, scale: 1.5 },
    tag: { x: 5.6, z: 6.9 },
  },
}
