// Types for the parts of the vendored papercraft paperkit-3d.js that Somi uses.
import type * as THREE from 'three'
import type { Box, Outline, Paint } from './paperkit-2d.js'

export { Spring, FlapSpring, windSway } from './paper-motion.js'

export interface PaperTextures {
  sheet: HTMLCanvasElement
  map: THREE.CanvasTexture
  normalMap: THREE.CanvasTexture
  unitsPerTile: number
}

export function paperTextures(
  renderer: THREE.WebGLRenderer,
  options?: {
    color?: string
    seed?: number
    size?: number
    unitsPerTile?: number
    normalStrength?: number
    fibres?: number
    mottle?: number
  },
): PaperTextures

export const PAPER_LIGHT: {
  wrap: { value: number }
  leak: { value: THREE.Color }
  trans: { value: number }
  transTint: { value: THREE.Color }
}

export function paperMaterial(options?: {
  color?: THREE.ColorRepresentation
  map?: THREE.Texture | null
  normalMap?: THREE.Texture | null
  normalScale?: number
  side?: THREE.Side
  emissive?: THREE.ColorRepresentation | null
  emissiveIntensity?: number
  vertexColors?: boolean
  alphaTest?: number
}): THREE.MeshLambertMaterial

export function cloneMaterial<M extends THREE.Material>(m: M): M
export function edgeColorFor(printColor: string, core?: string): string
export function setPrintScale(k?: number): void
export function printScale(): number

export interface CardOptions {
  paint?: Paint | null
  paper?: PaperTextures
  thickness?: number
  edgeWidth?: number
  edgeColor?: string
  ink?: string
  keyline?: boolean
  contact?: { amount: number; height: number; color?: string } | null
  pxPerUnit?: number
  backRes?: number
  seed?: number
  back?: 'kraft' | 'mirror' | Paint | false
  tone?: number
  geomPts?: Outline | null
  materials?: THREE.Material[] | null
  folds?: Array<'bottom' | 'top' | 'left' | 'right'> | ((x0: number, y0: number, x1: number, y1: number) => boolean)
  rimLight?: [number, number]
  glowColor?: string
  glow?: number
  effects?: number
  holes?: Outline[] | null
}

export interface CardData {
  thickness: number
  box?: Box
  color?: string
  outline: Outline
  slot?: number
}

/** A printed card: stands in the XY plane facing +Z, its fold line on the X axis. */
export type CardMesh = THREE.Mesh<THREE.ExtrudeGeometry, THREE.MeshLambertMaterial[]> & {
  userData: { card: CardData; setGlow?: (v: number) => void }
}

export function makeCard(pts: Outline, options?: CardOptions): CardMesh

export interface CardClip {
  a: string
  b: string
  kind: 'through' | 'overlap'
  depth: number
}
export function cardClips(root: THREE.Object3D, options?: { tol?: number; grid?: number }): CardClip[]

export interface Spring1D {
  step(dt: number): number
  set?(target: number): void
  reset?(p?: number): unknown
  target?: number
  p?: number
  x?: number
}

export interface Hinge {
  group: THREE.Group
  pivot: THREE.Group
  spring: Spring1D
  delay: number
  open: number
  sway: number
  onStart: ((h: Hinge) => void) | null
  set(open: number, delay?: number): void
  reset(p?: number): void
  update(dt: number): number
  readonly p: number
}

export function hinge(
  child: THREE.Object3D,
  options?: {
    at?: THREE.Vector3
    yaw?: number
    open?: number
    size?: number
    flat?: number
    rest?: number
    delay?: number
    spring?: Spring1D | null
  },
): Hinge

export function crossCard(
  pts: Outline,
  options?: CardOptions & {
    halves?: 'both' | 'front' | 'back'
    main?: 'full' | 'left' | 'right'
    angle?: number
    second?: Partial<CardOptions> & { pts?: Outline; ymax?: number; scale?: number }
  },
): THREE.Group & { userData: { follow: (p: number) => void } }

/** Walls folded round a footprint ([x, z] points, the first edge the front wall), with a flat lid, a pyramid or none. */
export function prismFold(
  footprint: Array<[number, number]>,
  options?: {
    h?: number
    roof?: 'flat' | 'pyramid' | 'none'
    roofH?: number
    paper?: PaperTextures
    seed?: number
    thickness?: number
    edgeWidth?: number
    paints?: { wall?: Paint | Paint[]; roof?: Paint | Paint[] }
    holes?: Record<number, Outline[]>
    rimLight?: [number, number]
    print?: { pxPerUnit?: number; effects?: number }
    center?: boolean
  },
): THREE.Group & { userData: { follow: (p: number) => void; top?: THREE.Group } }

export function extrudedLayerStack(
  shapeOrPts: THREE.Shape | Outline,
  options?: {
    layers?: Array<{ depth: number; color: string; z?: number; scale?: number; edgeColor?: string; faceCanvas?: HTMLCanvasElement }>
    holes?: Outline[]
    scale?: number
    paper?: PaperTextures
    edgeColor?: string
    bevel?: number
    curveSegments?: number
  },
): THREE.Group

export interface PaperLights {
  key: THREE.DirectionalLight
  fill: THREE.DirectionalLight
  sky: THREE.HemisphereLight
}

export function paperLights(
  scene: THREE.Scene,
  options?: {
    key?: THREE.ColorRepresentation
    keyIntensity?: number
    keyDir?: [number, number, number]
    fill?: THREE.ColorRepresentation
    fillIntensity?: number
    fillDir?: [number, number, number]
    sky?: THREE.ColorRepresentation
    ground?: THREE.ColorRepresentation
    skyIntensity?: number
    target?: THREE.Vector3
    shadowExtent?: number
    mapSize?: number
    distance?: number
  },
): PaperLights

export function enableSoftShadows(
  light: { shadow: { camera: { left: number; right: number; near: number; far: number } } },
  options?: {
    softness?: number
    maxPenumbra?: number
    minPenumbra?: number
    sheet?: number
    blockerSamples?: number
    filterSamples?: number
  },
): boolean

export function fitShadow(lights: PaperLights, center: THREE.Vector3): void

export interface LensOptions {
  focusBand: number
  ramp: number
  maxBlur: number
  nearGain: number
  farGain: number
  depthWeight: number
  taps: number
  highlightBoost: number
  falloff: number
  falloffTint: number
  edgeLine: number
  edgeLineColor: string
  edgeLinePx: number
  ao: number
  aoRadius: number
  aoBias: number
  aoTint: string
  exposure: number
  tint: [number, number, number]
  saturation: number
  contrast: number
  greenDesat: number
  shadowTint: string
  shadowLift: number
  haze: string
  hazeStart: number
  hazeEnd: number
  hazeAmount: number
  vignette: number
  vignetteColor: string
  grain: number
  grainSize: number
  chroma: number
  sharpen: number
}

export const LENS_DEFAULTS: LensOptions

/** The macro-lens post chain: tilt-shift DOF from depth and screen height, then the paper grade. */
export class PaperPost {
  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, options?: Partial<LensOptions>)
  o: LensOptions
  focus: THREE.Vector3
  view: number
  bandScale?: number
  magnify?: number
  readonly rtScene: THREE.WebGLRenderTarget & { depthTexture: THREE.DepthTexture }
  /** The depth-of-field pass. Its uniforms (uDof, uDof2, uKD, uRes, uNear, uFar, tDepth) hold the last frame's
   *  focus once render() has run: a later pass can share them to blur the way the lens does. */
  readonly dof: THREE.ShaderMaterial & {
    uniforms: Record<'uDof' | 'uDof2', { value: THREE.Vector4 }> &
      Record<'uKD' | 'uNear' | 'uFar', { value: number }> & { uRes: { value: THREE.Vector2 }; tDepth: { value: THREE.DepthTexture } }
  }
  readonly H: number
  readonly S: number
  apply(): void
  setSize(w: number, h: number): void
  render(time?: number): void
  dispose(): void
}
