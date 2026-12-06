// Where everything stands on the desk, in world units (1 unit ~ 1 cm of card; an animal ~4 tall). y is up from the desk
// top, the camera looks from +z toward -z. The book is the far subject; the objects you touch sit nearer, in the thumb
// zone on a phone.
import { PAGE } from '../scenes/layouts'

export interface Spot {
  readonly x: number
  readonly z: number
  /** Turn about y, radians. */
  readonly yaw?: number
}

export interface DeskLayout {
  readonly kind: 'tall' | 'portrait' | 'landscape'
  /** The book's spine (its far edge) runs along x at this depth; the lower page reaches toward +z. */
  readonly book: Spot
  readonly turntable: Spot
  readonly crate: Spot
  readonly coil: Spot
  readonly fan: Spot
  readonly owl: Spot
  /** The wall behind the desk. */
  readonly wallZ: number
  readonly pitchDeg: number
  readonly fov16x9: number
  readonly margin: { readonly x: number; readonly top: number; readonly bottom: number }
}

/**
 * A phone held upright (narrower than ~5:8): the book across the top, then the turntable alone and big in the
 * middle, the fan and coil flanking it lower down, the crate and lamp nearest, under the thumb. Spreading the rows
 * toward the reader uses the height a tall screen has spare, and brings the turntable closer to the lens.
 */
const TALL: DeskLayout = {
  kind: 'tall',
  book: { x: 0, z: -16 },
  turntable: { x: 0, z: 3 },
  fan: { x: -5.6, z: 9.6, yaw: 0.35 },
  coil: { x: 5.4, z: 10.2 },
  crate: { x: -2.2, z: 17 },
  owl: { x: 5.9, z: 16.6, yaw: -0.3 },
  wallZ: -30,
  pitchDeg: 47,
  fov16x9: 28,
  margin: { x: 0.025, top: 0.04, bottom: 0.03 },
}

/** A squarer upright window: the book across the top, a row of desk objects under it, the crate and lamp nearest. */
const PORTRAIT: DeskLayout = {
  kind: 'portrait',
  book: { x: 0, z: -13 },
  fan: { x: -7.6, z: 3.6, yaw: 0.35 },
  turntable: { x: 0.6, z: 4.8 },
  coil: { x: 7.7, z: 3.2 },
  crate: { x: -3.2, z: 13.8 },
  owl: { x: 6.4, z: 13.2, yaw: -0.3 },
  wallZ: -27,
  pitchDeg: 46,
  fov16x9: 28,
  margin: { x: 0.03, top: 0.05, bottom: 0.04 },
}

/** A wide screen: the book in the middle, the turntable and coil to its right, the fan, crate and lamp to its left. */
const LANDSCAPE: DeskLayout = {
  kind: 'landscape',
  book: { x: 0, z: -9 },
  fan: { x: -17.5, z: -6, yaw: 0.4 },
  turntable: { x: 16.5, z: -1.5, yaw: -0.12 },
  coil: { x: 16, z: 8.2 },
  crate: { x: -15.5, z: 5.5, yaw: 0.12 },
  owl: { x: -6.8, z: 8.5, yaw: 0.2 },
  wallZ: -25,
  pitchDeg: 44,
  fov16x9: 28,
  margin: { x: 0.04, top: 0.06, bottom: 0.05 },
}

export function layoutFor(aspect: number): DeskLayout {
  return aspect < 0.62 ? TALL : aspect < 1 ? PORTRAIT : LANDSCAPE
}

/** The book's boards: they overhang the pages, sit this thick, and the cover hinges this high off the desk. */
export const BOOK_BOARD = { overhang: 0.3, thickness: 0.42, spineY: 0.5 } as const

/** The open book's extent: the lower board and the cover leaning back 10° from the spine, boards included. */
export function bookExtent(layout: DeskLayout) {
  const lean = (10 * Math.PI) / 180
  const { x, z } = layout.book
  const cover = PAGE.backHeight + BOOK_BOARD.overhang
  return {
    x0: x - PAGE.width / 2 - BOOK_BOARD.overhang,
    x1: x + PAGE.width / 2 + BOOK_BOARD.overhang,
    zBack: z - Math.sin(lean) * cover - BOOK_BOARD.thickness,
    zFront: z + PAGE.depth + BOOK_BOARD.overhang,
    top: BOOK_BOARD.spineY + Math.cos(lean) * cover + BOOK_BOARD.thickness * Math.sin(lean),
  }
}
