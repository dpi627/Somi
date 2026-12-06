// Types for the parts of the vendored papercraft paper-life.js that Somi uses.
import type * as THREE from 'three'

export interface LifeKind {
  mesh?: THREE.InstancedMesh
}

type DayNight = { day?: number; night?: number }

export interface Life {
  group: THREE.Group
  /** Things that fall and settle: petals, leaves; rain with { cut: 'streak', streak: true }. */
  fallers(
    options?: {
      count?: number
      colors?: string[]
      cut?: string
      size?: [number, number]
      fall?: [number, number]
      sway?: number
      tumble?: number
      land?: number
      wind?: number
      streak?: boolean
      ground?: number
    } & DayNight,
  ): LifeKind
  /** Fireflies with glow > 0 (a pulsing dot, no wings). */
  flyers(
    options?: {
      count?: number
      colors?: string[]
      size?: number
      roam?: number
      height?: [number, number]
      flap?: number
      anchors?: Array<[number, number]> | null
      glow?: number
      cut?: string
    } & DayNight,
  ): LifeKind
  /** Smoke: rising soft puffs from fixed points or from objects while they stand upright. */
  puffs(
    options?: {
      at?: Array<[number, number, number] | { object: THREE.Object3D; offset?: [number, number, number] }>
      perEmitter?: number
      life?: number
      rise?: number
      size?: [number, number]
      drift?: number
      wobble?: number
      spin?: number
      colors?: string[]
      cut?: string
    } & DayNight,
  ): LifeKind
  update(dt: number, at?: THREE.Vector3 | null): void
  reset(at?: THREE.Vector3 | null): void
  setNight(k: number): void
  readonly time: number
}

export function createLife(options: {
  scene: THREE.Scene | THREE.Object3D
  camera: THREE.Camera
  heroHeight?: number
  seed?: number
  wind?: [number, number]
  box?: { w: number; d: number; h: number }
  groundY?: ((x: number, z: number) => number) | null
}): Life
