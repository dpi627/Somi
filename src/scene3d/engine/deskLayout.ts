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
  /** The book's spine (its far edge) runs across its own x at this spot; the lower page reaches toward its own +z.
   *  It lies a little askew on the desk (`yaw`), the way a book is put down, not squared to the camera. */
  readonly book: Spot
  /** How much bigger than its drawing the book (and everything in it) is printed in this layout. */
  readonly bookScale: number
  readonly turntable: Spot
  readonly crate: Spot
  readonly coil: Spot
  readonly fan: Spot
  readonly owl: Spot
  /** The wall behind the desk. */
  readonly wallZ: number
  /**
   * The window in that wall: its centre along x and the height of its sill. Only the strip of wall just above the desk
   * is in frame from 45°, so the sill sits low and the panes show beside or above the book.
   */
  readonly window: { readonly x: number; readonly sill: number }
  /** Where the moon hangs in the window, as fractions of the pane (u across from the left, v up from the sill):
   *  somewhere the book's back page and the frame leave clear in this layout's frame. */
  readonly moon: { readonly u: number; readonly v: number }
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
  book: { x: 0.2, z: -17.5, yaw: -0.05 },
  bookScale: 1.06,
  turntable: { x: 0.6, z: 3.6, yaw: -0.07 },
  fan: { x: -6, z: 12.4, yaw: 0.42 },
  coil: { x: 5.6, z: 13.2 },
  crate: { x: -2.6, z: 19.8, yaw: 0.1 },
  owl: { x: 6.4, z: 19.6, yaw: -0.34 },
  wallZ: -31,
  window: { x: -9, sill: 1 },
  moon: { u: 0.3, v: 0.75 },
  pitchDeg: 47,
  fov16x9: 28,
  margin: { x: 0.02, top: 0.035, bottom: 0.03 },
}

/**
 * A squarer window, upright or a little wider than tall: the book big across the top, the turntable tucked under it a
 * little to the right with the fan leaning in from the left and the coil smoking beside it, the crate and the lamp
 * nearest, all of it turned this way and that as things are on a desk someone uses.
 */
const PORTRAIT: DeskLayout = {
  kind: 'portrait',
  book: { x: -0.4, z: -14.5, yaw: -0.08 },
  bookScale: 1.14,
  fan: { x: -11.8, z: 5.4, yaw: 0.5 },
  turntable: { x: 2.2, z: 6.6, yaw: -0.16 },
  coil: { x: 14.6, z: 9.6 },
  crate: { x: -7.2, z: 14.6, yaw: 0.2 },
  owl: { x: 9.8, z: 16.4, yaw: -0.38 },
  wallZ: -28,
  window: { x: -11, sill: 1 },
  moon: { u: 0.2, v: 0.34 },
  pitchDeg: 46,
  fov16x9: 28,
  margin: { x: 0.03, top: 0.04, bottom: 0.035 },
}

/**
 * A wide screen: the book in the middle turned a little toward the window, the turntable close on its right with the
 * coil in front of it, the fan in the far left corner leaning in, the crate and the lamp at the near left.
 */
const LANDSCAPE: DeskLayout = {
  kind: 'landscape',
  book: { x: -1.2, z: -10.5, yaw: -0.12 },
  bookScale: 1.18,
  fan: { x: -18.6, z: -6.2, yaw: 0.55 },
  turntable: { x: 17.4, z: -3.2, yaw: -0.24 },
  coil: { x: 14.8, z: 9.4 },
  crate: { x: -15.6, z: 7.2, yaw: 0.3 },
  owl: { x: -6.6, z: 10.2, yaw: 0.24 },
  wallZ: -26,
  window: { x: -14, sill: 1 },
  moon: { u: 0.26, v: 0.4 },
  pitchDeg: 44,
  fov16x9: 28,
  margin: { x: 0.04, top: 0.05, bottom: 0.045 },
}

export function layoutFor(aspect: number): DeskLayout {
  return aspect < 0.62 ? TALL : aspect < 1.2 ? PORTRAIT : LANDSCAPE
}

/** The window's pane, in world units (the frame's bars stand a little proud of it). */
export const WINDOW = { width: 14, height: 11 } as const

/** The book's boards: they overhang the pages, sit this thick, and the cover hinges this high off the desk. */
export const BOOK_BOARD = { overhang: 0.3, thickness: 0.42, spineY: 0.5 } as const

/** Where Somi stands on the shut book's cover, in book units: off-centre toward the reader, and how tall the figure stands. */
export const COVER_FIGURE = { x: 2.6, z: 8.1, height: 6.4 } as const

/** The bookmark ribbon trailing out from under the book's front edge onto the desk, in book units. */
export const RIBBON = { x: -4.4, length: 3.4, width: 0.62, yaw: -0.3 } as const

type Point3 = readonly [number, number, number]

/** A point in the book's own units (x across, y up, z from the spine toward the reader) on the desk. */
export function bookToDesk(layout: DeskLayout, x: number, y: number, z: number): Point3 {
  const k = layout.bookScale
  const yaw = layout.book.yaw ?? 0
  const c = Math.cos(yaw)
  const s = Math.sin(yaw)
  return [layout.book.x + k * (x * c + z * s), k * y, layout.book.z + k * (-x * s + z * c)]
}

/**
 * The corners of the book's extent on the desk, for the camera: open, the lower board and the cover leaning back 10°
 * from the spine; shut, the closed boards with Somi standing on them. The ribbon's tail is in both.
 */
export function bookCorners(layout: DeskLayout, open: boolean): Point3[] {
  const lean = (10 * Math.PI) / 180
  const { overhang, thickness, spineY } = BOOK_BOARD
  const cover = PAGE.backHeight + overhang
  const x0 = -PAGE.width / 2 - overhang
  const x1 = PAGE.width / 2 + overhang
  const zFront = PAGE.depth + overhang
  const box = open
    ? { z0: -Math.sin(lean) * cover - thickness, y1: spineY + Math.cos(lean) * cover + thickness * Math.sin(lean) }
    : { z0: -0.4, y1: spineY + 2 * thickness }
  const out: Point3[] = []
  for (const x of [x0, x1]) for (const y of [0, box.y1]) for (const z of [box.z0, zFront]) out.push(bookToDesk(layout, x, y, z))
  if (!open) {
    const f = COVER_FIGURE
    for (const dx of [-1.6, 1.6]) out.push(bookToDesk(layout, f.x + dx, box.y1 + f.height, f.z))
  }
  const tail = ribbonTail()
  out.push(bookToDesk(layout, tail[0], 0, tail[1]))
  return out
}

/** The ribbon's free end on the desk, in book units. */
export function ribbonTail(): readonly [number, number] {
  const zFront = PAGE.depth + BOOK_BOARD.overhang
  return [RIBBON.x + Math.sin(RIBBON.yaw) * RIBBON.length, zFront + Math.cos(RIBBON.yaw) * RIBBON.length]
}
