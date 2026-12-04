import type { ReactNode } from 'react'

/** Every scene card is drawn in the book's coordinates: 360 x 320, the gutter fold at y = 246. */
export const BOOK_W = 360
export const BOOK_H = 320
export const GUTTER_Y = 246

export interface SceneLayer {
  key: string
  /** y of the card's hinge (its foot on the lower page); cards rise about it, far to near. */
  hinge: number
  /** `far` cards get a wider, fainter shadow; `none` for tissue (light passes through, no cast shadow). */
  card?: 'near' | 'far' | 'none'
  /** Tilt-shift: far ridges and the near foreground are soft, the sleeper's band is sharp. */
  blur?: 'far' | 'near'
  /** A card that sways a hair in the night air (±0.6°). */
  sway?: boolean
  content: ReactNode
  /** Animated bits on this card (fireflies, sleeping marks): drawn unfiltered on top, so a moving dot never makes the
   *  browser re-run the card's shadow filter. */
  life?: ReactNode
}

export interface SceneSpec {
  /** Printed on the standing back page, behind every card. */
  sky: ReactNode
  skyTone: string
  /** The lower page's printed ground. */
  ground: string
  groundMarks?: ReactNode
  layers: readonly SceneLayer[]
  /** Life that is not a card (rain strips): drawn above the cards, never rising. */
  overlay?: ReactNode
}
