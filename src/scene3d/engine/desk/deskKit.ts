// The desk objects' paper primitives: printed cards lying flat or standing, and closed paper boxes and drums folded
// round a footprint. Everything is cardstock printed with the paper sheet, like the book's cards; the desk objects are
// simply bigger and never fold away.
import * as THREE from 'three'
import { shape, type Outline, type Paint } from '../../../vendor/papercraft/paperkit-2d.js'
import { makeCard, prismFold, type CardMesh } from '../../../vendor/papercraft/paperkit-3d.js'
import type { Kit } from '../types'

let seeds = 700

export interface PrintOptions {
  /** Print pixels per world unit (the book's cards print at 40). */
  readonly ppu?: number
  readonly thickness?: number
  /** The printed cut edge's width; 0 for none. */
  readonly edge?: number
  /** Print the underside too (kraft): only for cards that are ever seen from below. */
  readonly back?: boolean
  /** Lit parts painted with P.glow() take this emissive colour. */
  readonly glowColor?: string
  readonly glow?: number
  /** Windows cut through the card, inside its outline. */
  readonly holes?: Outline[]
}

function card(kit: Kit, pts: Outline, paint: Paint, o: PrintOptions, folds: Array<'bottom'>): CardMesh {
  return makeCard(pts, {
    paint,
    paper: kit.paper,
    seed: seeds++,
    thickness: o.thickness ?? 0.08,
    edgeWidth: o.edge ?? 0.05,
    pxPerUnit: o.ppu ?? 44,
    folds,
    contact: null,
    back: o.back ? 'kraft' : false,
    effects: 1,
    ...(o.glowColor ? { glowColor: o.glowColor } : {}),
    ...(o.glow !== undefined ? { glow: o.glow } : {}),
    ...(o.holes?.length ? { holes: o.holes } : {}),
  })
}

export interface LyingCard extends THREE.Group {
  readonly card: CardMesh
}

/**
 * A printed card lying face up, its underside on y = 0 of the returned group. The drawing's x runs to the right and
 * its y away from the reader (toward -z).
 */
export function lyingCard(kit: Kit, pts: Outline, paint: Paint, o: PrintOptions = {}): LyingCard {
  const mesh = card(kit, pts, paint, o, [])
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = (o.thickness ?? 0.08) / 2
  const group = new THREE.Group() as THREE.Group & { card: CardMesh }
  group.add(mesh)
  group.card = mesh
  return group
}

/** A printed card standing on its base (y = 0), facing +z. */
export function standingCard(kit: Kit, pts: Outline, paint: Paint, o: PrintOptions = {}): CardMesh {
  return card(kit, pts, paint, o, ['bottom'])
}

/** A circle as a cut outline (the cards are cut along straight segments: enough of them read as round). */
export const circle = (r: number, n = 48): Outline => shape.ngon(n, r, { phase: 0 })

/** A rectangle centred on the origin. */
export const rect = (w: number, h: number): Outline => shape.rect(w, h).map(([x, y]) => [x, y - h / 2])

export interface BoxPaints {
  /** One print for every wall, or a list cycled round them (the first is the front, facing the reader). */
  readonly wall: Paint | readonly Paint[]
  /** The lid, drawn with x to the right and y away from the reader, from the front edge (y = 0) to the back. */
  readonly lid?: Paint
}

/**
 * A closed paper volume standing on y = 0, centred on the origin: walls folded round `footprint` ([x, z] points in
 * order round it, the first edge the front wall), and a printed lid unless `lid` is false (an open crate).
 */
export function paperBox(kit: Kit, footprint: Array<[number, number]>, h: number, paints: BoxPaints, o: PrintOptions = {}): THREE.Group {
  return prismFold(footprint, {
    h,
    roof: paints.lid ? 'flat' : 'none',
    paper: kit.paper,
    seed: seeds++,
    thickness: o.thickness ?? 0.08,
    edgeWidth: o.edge ?? 0.05,
    paints: { wall: paints.wall as Paint | Paint[], ...(paints.lid ? { roof: paints.lid } : {}) },
    print: { pxPerUnit: o.ppu ?? 44, effects: 1 },
    center: true,
  })
}

/** A footprint for paperBox: a rectangle w across and d deep, front edge first. */
export const boxFootprint = (w: number, d: number): Array<[number, number]> => [
  [-w / 2, d / 2],
  [w / 2, d / 2],
  [w / 2, -d / 2],
  [-w / 2, -d / 2],
]

/** A footprint for paperBox: a round drum of `sides` walls, front edge first. */
export function drumFootprint(r: number, sides = 16): Array<[number, number]> {
  const out: Array<[number, number]> = []
  for (let i = 0; i < sides; i += 1) {
    // start half a side left of the front, so the first wall faces the reader
    const a = Math.PI / 2 + Math.PI / sides - (i / sides) * Math.PI * 2
    out.push([Math.cos(a) * r, Math.sin(a) * r])
  }
  return out
}

/** Every material of a subtree (for tinting or lighting a whole object at once). */
export function materialsOf(root: THREE.Object3D): THREE.MeshLambertMaterial[] {
  const out = new Set<THREE.MeshLambertMaterial>()
  root.traverse((node) => {
    const mesh = node as THREE.Mesh
    if (!mesh.isMesh) return
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) out.add(material as THREE.MeshLambertMaterial)
  })
  return [...out]
}
