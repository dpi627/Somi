import type { Island } from '../island/preferences'
// The seam between Somi's React state and the three.js desk world. Eager code (App, the hotspot components, tests)
// may import this file; it must never import three or anything under ./engine, which only loads through import().
import type { ActivePanel, AppStatus, NoiseType, TrackId } from '../types/somi'

/** Every 3D object a reader can reach has a transparent DOM hotspot laid over its projection on screen. */
export type HotspotId = 'cover' | 'book' | 'clasp' | 'platter' | 'knob' | 'mute' | 'coil' | 'fan' | 'owl' | `sleeve:${TrackId}`

/** A rectangle in viewport CSS pixels. */
export interface ScreenRect {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
  /** Distance from the camera to the object's nearest point: nearer hotspots stack above further ones. */
  readonly depth?: number
}

export type HotspotRects = ReadonlyMap<HotspotId, ScreenRect>

export type CoverPhase = 'closed' | 'opening' | 'gone'
/** `closed` while the cover is shut, `folding` while a page turns to the next record, `standing` otherwise. */
export type BookPhase = 'closed' | 'folding' | 'standing'
/** Which way the last page turn went: forward (+1, next record) or back (-1). */
export type TurnDirection = 1 | -1

/** The paper tag beside a tapped animal: shown until the next tap on it, then fading out. */
export interface RevealState {
  readonly trackId: TrackId
  readonly phase: 'shown' | 'fading'
}

/** A record lifted out of the crate and carried by the pointer. */
export interface RecordDragState {
  readonly trackId: TrackId
  readonly clientX: number
  readonly clientY: number
  readonly overPlatter: boolean
}

/** Everything the world draws, as one value. The world diffs consecutive states and animates toward the new one. */
export interface WorldState {
  readonly island: Island
  readonly status: AppStatus
  /** The friends are up and at work. Otherwise they sleep, as their portraits do. */
  readonly awake: boolean
  readonly reducedMotion: boolean
  /** `still` while the page is hidden: the render loop stops (the music does not). */
  readonly motion: 'live' | 'still'
  /**
   * `stirring`: left alone, the shut book has just begun to shake, with light and gold dust escaping from its pages.
   * `pressed`: a finger is down on it. It glows and lifts a crack, about to open.
   */
  readonly cover: { readonly phase: CoverPhase; readonly stirring: boolean; readonly pressed: boolean }
  /** The flat strap beside the open book raises its end while the reader is over its button. */
  readonly clasp: { readonly lifted: boolean }
  readonly book: {
    /** The scene the spread shows now (it changes half-way through a page turn). */
    readonly sceneId: TrackId
    readonly phase: BookPhase
    readonly turn: TurnDirection
  }
  readonly reveal: RevealState | null
  readonly turntable: {
    readonly trackId: TrackId
    /** Tonearm swing from its rest, in degrees. */
    readonly armDeg: number
    readonly spinning: boolean
    readonly volume: number
    readonly muted: boolean
    readonly dropReady: boolean
  }
  readonly crate: { readonly activeTrackId: TrackId; readonly drag: RecordDragState | null }
  readonly coil: {
    /** 0 = a whole coil, 1 = burnt to the centre. */
    readonly burnFraction: number
    readonly lit: boolean
    readonly unlimited: boolean
    readonly sleepComputer: boolean
  }
  readonly fan: { readonly noiseType: NoiseType; readonly level: number; readonly running: boolean }
  readonly lamp: { readonly on: boolean }
  readonly panel: ActivePanel
}

export interface PickHit {
  readonly kind: 'animal'
  readonly trackId: TrackId
}

export interface DeskWorld {
  /** Called on every React commit with the latest state. */
  setState(state: WorldState): void
  /** What lies under a viewport point, if it is something that answers a press (the sleeping animal). */
  pick(clientX: number, clientY: number): PickHit | null
  /** Hotspot rectangles, sent whenever one moves by more than half a pixel. Returns an unsubscribe function. */
  onLayout(listener: (rects: HotspotRects) => void): () => void
  dispose(): void
}

export interface DeskWorldOptions {
  /** The world creates its own canvas inside this element. */
  readonly container: HTMLElement
  /** The part of the container the open book fills. The shut one comes forward and uses all of it. */
  readonly area: HTMLElement
  readonly initialState: WorldState
  /** Keep the canvas alive on loss. The owner replaces the world when its context returns. */
  readonly onContext?: (lost: boolean) => void
}

export type DeskWorldFactory = (options: DeskWorldOptions) => DeskWorld
