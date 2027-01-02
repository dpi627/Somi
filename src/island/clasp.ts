import { BufferAttribute, BufferGeometry, Group } from 'three'
import { mix, smooth, stretch } from './easing'
import { group, toys } from './toys'

/** From the back cover round the fore edge, then on over the front cover to the button. */
const REACH = 1.16
const TONGUE = 0.51
export const CLASP_WIDTH = 0.86
const WIDTH = CLASP_WIDTH
const THICK = 0.11
/** Where the strap leaves the back cover. Lying flat, part of it slides in under the cover. */
const EDGE = 5.13
const TUCKED = 4.25
const FLOOR = -0.69
/** The far end of the strap when it lies flat, for framing the open book. */
export const CLASP_TIP = TUCKED + REACH + TONGUE + 0.43
/** The corners of the part that shows beside the open book. */
export const CLASP_CORNERS = [EDGE, CLASP_TIP].flatMap((x) =>
  [-1, 1].map((side) => [x, FLOOR, (side * WIDTH) / 2] as const),
)

/** A puffy five-pointed star, the same from either side: the strap shows both. */
function star() {
  const rim = Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5
    const r = i % 2 ? 0.52 : 1
    return [r * Math.sin(a), 0, -r * Math.cos(a)]
  })
  const points = rim.flatMap((p, i) => {
    const q = rim[(i + 1) % rim.length]
    return [[0, 1, 0], q, p, [0, -1, 0], p, q].flat()
  })
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(new Float32Array(points), 3))
  shape.computeVertexNormals()
  return shape
}

/** A coral strap with a gold star button. It holds the shut book closed, and lies beside the open one. */
export function clasp() {
  const root = new Group()
  function strap(parent: Group, x: number, length: number, finish?: (kit: ReturnType<typeof toys>, part: Group) => void) {
    const part = group(parent, x, 0, 0)
    const kit = toys()
    kit.box(part, '#f76546', length / 2, 0, 0, length + 0.05, THICK, WIDTH)
    kit.tube(part, '#f76546', 0, 0, 0, THICK / 2, WIDTH * 0.97).rotation.x = Math.PI / 2
    for (const side of [-1, 1])
      for (let stitch = 0.12; stitch < length; stitch += 0.2)
        kit.box(part, '#ffe3b0', stitch, 0, side * WIDTH * 0.4, 0.11, THICK * 1.16, 0.03)
    finish?.(kit, part)
    kit.bake(part)
    return part
  }
  const side = strap(root, 0, REACH)
  const tongue = strap(side, REACH, TONGUE, (kit, part) => {
    kit.tube(part, '#f76546', TONGUE, 0, 0, WIDTH / 2, THICK * 0.96)
    kit.tube(part, '#e98f2b', TONGUE, 0, 0, 0.36, THICK * 1.7)
    kit.add(star(), part, '#ffe98a', TONGUE, 0, 0, 0.35, 0.24, 0.35)
  })

  /** `wrapped` 0 lies flat, 1 is fastened. `lift` raises the flat tongue, `stretched` lets a stirring cover out a little. */
  function pose(wrapped: number, lift: number, stretched: number) {
    const round = smooth(stretch(wrapped, 0, 0.7))
    const over = smooth(stretch(wrapped, 0.3, 1))
    root.position.set(mix(TUCKED, EDGE, round), FLOOR, 0)
    side.rotation.z = (round * Math.PI) / 2
    side.scale.x = 1 + stretched
    tongue.rotation.z = mix(0.1 + 0.5 * lift, Math.PI / 2, over)
  }
  return { root, pose }
}
