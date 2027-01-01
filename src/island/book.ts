import { Group, Mesh, MeshStandardMaterial } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { group, toys } from './toys'

/** Bend the whole page block up from the valley of the binding and down at the fore edge. */
function leaf(
  parent: Group,
  side: number,
  y: number,
  width: number,
  height: number,
  depth: number,
  color: string,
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
  const page = new Mesh(shape, new MeshStandardMaterial({ color }))
  page.receiveShadow = true
  page.position.y = y
  if (side < 0) page.rotation.y = Math.PI
  parent.add(page)
  return page
}

export function binding() {
  const book = new Group()
  const kit = toys()
  for (const side of [-1, 1]) {
    leaf(book, side, -0.64, 5.12, 0.22, 5.94, '#117670', 0.13)
    leaf(book, side, -0.54, 5.06, 0.06, 5.88, '#68ccad', 0.14)
    for (let i = 0; i < 5; i++)
      leaf(
        book,
        side,
        -0.48 + i * 0.095,
        4.91 - i * 0.026,
        0.102,
        5.61 - i * 0.018,
        i % 2 ? '#ffdb98' : '#fff3c7',
        0.18 + i * 0.013,
      )
    leaf(book, side, -0.02, 4.81, 0.09, 5.56, '#fff6d7', 0.25)
    // Gilt corner guards.
    for (const z of [-1, 1]) {
      kit.box(book, '#ffb747', side * 4.88, -0.62, 2.82 * z, 0.53, 0.23, 0.35)
      kit.orb(book, '#ffe881', side * 4.88, -0.6, 2.999 * z, 0.067)
    }
  }
  kit.tube(book, '#187d78', 0, -0.57, 0, 0.26, 5.92).rotation.x = Math.PI / 2
  kit.bake(book)
  const turn = group(book)
  leaf(turn, 1, 0.04, 4.81, 0.075, 5.56, '#fff1bf', 0.26)
  turn.visible = false
  return { book, turn }
}

export function closedBook() {
  const book = new Group()
  const kit = toys()
  const { box, orb, hoop } = kit
  box(book, '#196866', 0, 0, -0.24, 4.4, 5.25, 0.21)
  box(book, '#ffe7ae', 0, 0, 0, 4.21, 5.04, 0.4)
  box(book, '#219986', 0, 0, 0.25, 4.4, 5.25, 0.21)
  box(book, '#116c6b', -1.91, 0, 0, 0.6, 5.28, 0.75)
  for (const d of [-1, 1]) {
    for (const y of [1.88, 2.06]) box(book, '#ffbd54', -1.91, y * d, 0, 0.63, 0.095, 0.775)
    box(book, '#f9d079', 0.23, d * 2.28, 0.355, 3.24, 0.055, 0.04)
    box(book, '#f9d079', 0.23 + 1.61 * d, 0, 0.355, 0.05, 4.6, 0.04)
    for (const e of [-1, 1]) {
      orb(book, '#ffde74', 0.23 + 1.56 * d, e * 2.21, 0.37, 0.125)
      orb(book, '#ffdb75', 0.23 + 1.2 * d, e * 1.75, 0.37, 0.055, 0.21, 0.04)
      orb(book, '#ffdb75', 0.23 + 1.2 * d, e * 1.75, 0.37, 0.16, 0.062, 0.04)
    }
  }
  orb(book, '#ffdf89', 0.23, 0.12, 0.36, 1.34, 1.34, 0.05)
  hoop(book, '#ed9844', 0.23, 0.12, 0.33, 1.23)
  box(book, '#f76546', 1.12, -2.62, 0.1, 0.43, 0.93, 0.06)
  kit.bake(book)
  return book
}
