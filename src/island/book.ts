import { Color, Euler, Group, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { clasp } from './clasp'
import { mix, smooth, stretch } from './easing'
import { group, toys } from './toys'

/** Height at which paper meets the lining of the boards. */
const LINING = -0.53
/** Shut, the pages press together and reach the edge of the covers, so they show between them. */
const PRESSED = 0.62
/** The plane where the two stacks of pages meet once the book is shut. The covers turn about it. */
const SEAM = LINING + 0.582 * PRESSED
/** The outside of a cover, measured from the seam. */
const COVER = 0.75 + SEAM
const WIDTH = 5.12

/** Open, the book lies on the clouds. Shut, it stands with its cover to the reader, turned to show its pages. */
const LYING = new Quaternion().setFromEuler(new Euler(0, -0.09, 0))
const STANDING = new Quaternion()
  .setFromEuler(new Euler(-0.31, -0.45, 0.09, 'YXZ'))
  .multiply(new Quaternion().setFromEuler(new Euler(Math.PI / 2, 0, 0)))
/** The middle of the shut book, and where it hovers: the point the camera looks at. */
const MIDDLE = new Vector3(WIDTH / 2 - 0.1, SEAM, 0)
export const HOVER = new Vector3(0, 1, 0)

/** Where a point of the open book lies in the world. */
export const onOpenBook = (x: number, y: number, z: number) => new Vector3(x, y, z).applyQuaternion(LYING)
/** And where a point of the shut book is, before it hovers or shakes. */
export const onShutBook = (x: number, y: number, z: number) =>
  new Vector3(x, y, z).sub(MIDDLE).applyQuaternion(STANDING).add(HOVER)
/** The outline of the pressed pages, in the plane between the covers. */
export const PAGE_EDGE = { left: 0.3, right: 5.02, bottom: 2.86, y: SEAM }
const TOWARDS_READER = new Vector3(0, 0, 1)

/** Bend a leaf up from the valley of the binding and down at the fore edge. */
function leaf(
  parent: Group,
  side: number,
  y: number,
  width: number,
  height: number,
  depth: number,
  material: MeshStandardMaterial,
  bend: number,
) {
  const shape = new RoundedBoxGeometry(width, height, depth, 7, Math.min(0.1, height * 0.48))
  const points = shape.attributes.position
  for (let i = 0; i < points.count; i++) {
    const u = points.getX(i) / width + 0.5
    points.setX(i, points.getX(i) + width / 2)
    points.setY(i, points.getY(i) + bend * Math.max(0, Math.sin(Math.PI * u)) ** 0.8)
  }
  shape.computeVertexNormals()
  const page = new Mesh(shape, material)
  page.castShadow = page.receiveShadow = true
  page.position.y = y
  if (side < 0) page.rotation.y = Math.PI
  parent.add(page)
}

/** The front cover's picture, drawn facing the reader with its middle at the origin. */
function frontispiece() {
  const face = new Group()
  const kit = toys()
  const { box, orb, hoop } = kit
  box(face, '#219986', 0.1, 0, 0, 4.72, 5.72, 0.12)
  box(face, '#116c6b', -2.28, 0, 0.005, 0.42, 5.9, 0.13)
  const x = 0.14
  for (const d of [-1, 1]) {
    for (const y of [2.13, 2.33]) box(face, '#ffbd54', -2.28, y * d, 0.012, 0.44, 0.1, 0.14)
    box(face, '#f9d079', x, d * 2.58, 0.07, 3.72, 0.062, 0.045)
    box(face, '#f9d079', x + 1.85 * d, 0, 0.07, 0.056, 5.2, 0.045)
    for (const e of [-1, 1]) {
      orb(face, '#ffde74', x + 1.8 * d, e * 2.51, 0.085, 0.14)
      orb(face, '#ffdb75', x + 1.38 * d, e * 1.98, 0.085, 0.062, 0.24, 0.045)
      orb(face, '#ffdb75', x + 1.38 * d, e * 1.98, 0.085, 0.18, 0.07, 0.045)
    }
  }
  orb(face, '#ffdf89', 0, 0.1, 0.07, 1.48, 1.48, 0.055)
  hoop(face, '#ed9844', 0, 0.1, 0.06, 1.38)
  kit.bake(face)
  return face
}

/**
 * One book, from lying open to standing shut. Its left half turns over the spine onto the right half while the whole
 * book is picked up and turned to the reader, and the clasp comes round to hold it. Opening plays the same way back.
 */
export function storybook() {
  const root = new Group()
  const board = new MeshStandardMaterial({ color: '#117670' })
  const lining = new MeshStandardMaterial({ color: '#68ccad' })
  const paper = ['#fff3c7', '#ffdb98', '#fff6d7'].map(
    (color) => new MeshStandardMaterial({ color, emissive: '#ffa726', emissiveIntensity: 0 }),
  )
  const unlit = paper.map((sheet) => sheet.color.clone())
  const lit = new Color('#ffd155')
  const halves = [-1, 1].map((side) => {
    const half = group(root, 0, SEAM, 0)
    const cover = group(half, 0, -SEAM, 0)
    const pages = group(half, 0, LINING - SEAM, 0)
    leaf(cover, side, -0.64, WIDTH, 0.22, 5.94, board, 0.13)
    leaf(cover, side, -0.54, 5.06, 0.06, 5.88, lining, 0.14)
    for (let i = 0; i < 5; i++)
      leaf(
        pages,
        side,
        -0.48 + i * 0.095 - LINING,
        4.91 - i * 0.026,
        0.102,
        5.61 - i * 0.018,
        paper[i % 2],
        0.18 + i * 0.013,
      )
    leaf(pages, side, -0.02 - LINING, 4.81, 0.09, 5.56, paper[2], 0.25)
    // Gilt corner guards.
    const kit = toys()
    for (const z of [-1, 1]) {
      kit.box(cover, '#ffb747', side * 4.88, -0.62, 2.82 * z, 0.53, 0.23, 0.35)
      kit.orb(cover, '#ffe881', side * 4.88, -0.6, 2.999 * z, 0.067)
    }
    kit.bake(cover)
    return { half, pages }
  })
  const [front] = halves

  // Drawn on the underside of the open book's left cover, which is the front of the shut one.
  const outside = group(front.half)
  outside.rotation.z = Math.PI
  const face = frontispiece()
  face.position.set(WIDTH / 2, COVER, 0)
  face.rotation.x = -Math.PI / 2
  outside.add(face)

  const spine = group(root)
  const binding = toys()
  binding.tube(spine, '#187d78', 0, 0, 0, 1, 5.92).rotation.x = Math.PI / 2
  for (const z of [-2.33, -2.13, 2.13, 2.33]) binding.tube(spine, '#ffbd54', 0, 0, z, 1.05, 0.1).rotation.x = Math.PI / 2
  binding.bake(spine)

  const turn = group(root)
  leaf(turn, 1, 0.04, 4.81, 0.075, 5.56, new MeshStandardMaterial({ color: '#fff1bf' }), 0.26)
  turn.visible = false

  const strap = clasp()
  root.add(strap.root)

  const middle = new Vector3()
  const tilt = new Quaternion()
  /**
   * Draws the book `shut` from 0, open, to 1, closed. `lift` raises the end of the flat strap. `glow` lights the pages
   * and pushes the shut cover open as far as the strap allows, and `rock` tips the book sideways about its middle.
   * Returns how far the scene may stand up and how near the book has come.
   */
  function pose(shut: number, { lift = 0, glow = 0, rock = 0 } = {}) {
    const fold = smooth(stretch(shut, 0.16, 0.74))
    const near = smooth(stretch(shut, 0.24, 0.94))
    front.half.rotation.z = -Math.PI * fold + 0.06 * glow * fold
    paper.forEach((sheet, i) => {
      sheet.color.lerpColors(unlit[i], lit, 0.6 * glow)
      sheet.emissiveIntensity = 0.62 * glow
    })
    for (const { pages } of halves) pages.scale.set(mix(1, 1.035, fold), mix(1, PRESSED, fold), mix(1, 1.04, fold))
    outside.visible = fold > 0.4
    spine.position.y = mix(-0.57, SEAM, fold)
    spine.scale.set(mix(0.26, 0.3, fold), mix(0.26, COVER, fold), 1)
    strap.pose(stretch(shut, 0.6, 1), lift, 0.2 * glow)
    root.quaternion.slerpQuaternions(LYING, STANDING, near)
    root.quaternion.premultiply(tilt.setFromAxisAngle(TOWARDS_READER, rock))
    middle.copy(MIDDLE).multiplyScalar(near).applyQuaternion(root.quaternion)
    root.position.copy(HOVER).multiplyScalar(near).sub(middle)
    return { rise: 1 - smooth(stretch(shut, 0, 0.26)), near }
  }
  pose(0)
  return { root, face, turn, pose }
}
