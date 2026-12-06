// Types for the parts of the vendored papercraft paperkit-2d.js that Somi uses.

export type Point = [number, number]
export type Outline = Point[]
export interface Box {
  x0: number
  y0: number
  x1: number
  y1: number
  w: number
  h: number
}
export type Rand = () => number
export type Ctx = CanvasRenderingContext2D

export function rng(seed?: number): Rand
export function toRGB(hex: string): [number, number, number]
export function toHex(rgb: [number, number, number]): string
export function mix(a: string, b: string, t: number): string
export function shade(color: string, k: number): string
export function rgba(color: string, alpha: number): string
export function bbox(pts: Outline): Box

export function paperSheet(options?: {
  size?: number
  color?: string
  seed?: number
  fibres?: number
  mottle?: number
  grain?: number
  tooth?: number
  inclusions?: number
  direction?: number
}): HTMLCanvasElement

export const shape: {
  rect(w: number, h: number): Outline
  mound(r: Rand, options?: { w?: number; h?: number; lobes?: number; depth?: number; n?: number }): Outline
  radial(
    r: Rand,
    options?: {
      cx?: number
      cy?: number
      rx?: number
      ry?: number
      lobes?: number
      depth?: number
      spiky?: boolean
      wobble?: number
      n?: number
      stalk?: { w: number; base: number } | null
    },
  ): Outline
  hill(r: Rand, options?: { w?: number; h?: number; bumps?: number; n?: number }): Outline
  waves(r: Rand, options?: { w?: number; h?: number; crests?: number; n?: number }): Outline
  ngon(n?: number, r?: number, options?: { phase?: number }): Outline
  roundedRect(w: number, h: number, r?: number, segs?: number): Outline
  cloud(r: Rand | number, options?: { w?: number; h?: number; puffs?: number; n?: number }): Outline
  fromDrawing(draw: (g: Ctx) => void, options?: DrawingOptions): Outline
}

export function validateOutline(pts: Outline): { ok: boolean; area: number; selfIntersections: number; issues: string[] }

export function roughen(
  pts: Outline,
  r: Rand,
  options?: { amp?: number | null; step?: number | null; period?: number; tear?: number; keepBase?: boolean },
): Outline

export type MarkKind =
  | 'leaf'
  | 'dab'
  | 'dot'
  | 'tick'
  | 'scallop'
  | 'scale'
  | 'wave'
  | 'hatch'
  | 'brick'
  | 'panel'
  | 'rivet'
  | 'stripe'
  | 'window'

export interface LayerOptions {
  shadow?: number
  lip?: number
  shade?: number
  rim?: number
  felt?: number
  depth?: number
  alpha?: number
  light?: [number, number]
  shadowColor?: string | null
  lipColor?: string | null
  shadeColor?: string | null
  rimColor?: string | null
}

/** Ink picker inside P.parts / drawnPiece: ink(colour) = a layered cut part, ink(colour, 'print') = a flat print. */
export type Ink = (color: string, how?: 'print') => string

/** The painter handed to every print: draws in shape units (y up), clipped to the cut outline. */
export interface Painter {
  readonly g: Ctx
  readonly r: Rand
  readonly box: Box
  /** One reference print pixel in shape units. */
  readonly px: number
  readonly pts: Outline
  /** The card's smaller side. */
  readonly U: number
  clip(): void
  unclip(): void
  fill(color: string): void
  gradient(c0: string, c1: string, angle?: number): void
  innerShade(color: string, options?: { dx?: number; dy?: number; blurPx?: number; alpha?: number }): void
  marks(
    kind: MarkKind,
    options?: {
      color?: string
      alpha?: number
      size?: number
      units?: boolean
      density?: number
      angle?: number
      region?: Pick<Box, 'x0' | 'y0' | 'x1' | 'y1'>
      width?: number
      light?: string
      lit?: number
      dark?: string | null
    },
  ): void
  draw(fn: (g: Ctx, P: Painter) => void): void
  layer(shape: Path2D | Outline | ((g: Ctx, P: Painter) => void), color?: string, options?: LayerOptions): void
  parts(fn: (g: Ctx, ink: Ink) => void, options?: LayerOptions): void
  felt(amount?: number): void
  glow(fn: (g: Ctx, P: Painter) => void): void
  rim(options?: {
    width?: number
    color?: string
    dark?: string
    darkWidth?: number | null
    light?: [number, number]
    wobble?: number
    alpha?: number
    skip?: ((x0: number, y0: number, x1: number, y1: number) => boolean) | null
  }): void
  outline(color: string, options?: { widthPx?: number; misregPx?: [number, number]; alpha?: number }): void
  paper(sheet?: HTMLCanvasElement | null, strength?: number): void
}

export type Paint = (P: Painter) => void

export interface PrintResult {
  canvas: HTMLCanvasElement
  box: Box
  pxPerUnit: number
  mean: string
  glow: HTMLCanvasElement | null
}

export function printCard(
  pts: Outline,
  options?: {
    pxPerUnit?: number
    scale?: number
    sheet?: HTMLCanvasElement | null
    seed?: number
    paint?: Paint | null
    maxPx?: number
    bleed?: string | null
    tooth?: number
    effects?: number
    holes?: Outline[] | null
  },
): PrintResult

export function fillLeaf(g: Ctx, x: number, y: number, L: number, a: number, wf?: number): void
export function fillLimb(
  g: Ctx,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  w0: number,
  w1: number,
  n?: number,
): void
export function scallopTiles(P: Painter, region: Pick<Box, 'x0' | 'y0' | 'x1' | 'y1'>, options: { color: string; rows?: number }): void

export interface DrawingOptions {
  w?: number
  h?: number
  res?: number
  simplify?: number
  name?: string
}
export function fromDrawing(draw: (g: Ctx) => void, options?: DrawingOptions): Outline
export function drawnPiece(
  draw: (g: Ctx, ink: Ink) => void,
  options?: DrawingOptions & { finish?: boolean; layered?: boolean; layer?: LayerOptions },
): [Outline, Paint]

export const draw2: {
  ell(g: Ctx, x: number, y: number, rx: number, ry: number, rot?: number): void
  rect(g: Ctx, x: number, y: number, w: number, h: number, rr?: number): void
  poly(g: Ctx, pts: Outline): void
}

/** A smooth route through control points (Catmull-Rom): pts along it, dist(x, z) = distance to it. */
export function pathLine(ctrl: Point[], options?: { step?: number }): { pts: Point[]; dist(x: number, z: number): number }
