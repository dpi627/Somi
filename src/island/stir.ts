import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  type Quaternion,
} from 'three'
import { SHAKE_MS, STIR_MS } from '../scene3d/timings'
import { onShutBook, PAGE_EDGE } from './book'
import { CLASP_WIDTH } from './clasp'
import { mix, smooth, stretch } from './easing'

const TAU = Math.PI * 2

/**
 * One stir of the shut book, `ms` after it begins. Something inside wants out: the book shakes, light leaks from its
 * pages and the friend on the cover looks up. It goes on looking for a moment once the book is still.
 */
export function stirAt(ms: number) {
  const s = ms / 1000
  const shaking = ms > 0 && ms < SHAKE_MS ? Math.sin((Math.PI * ms) / SHAKE_MS) ** 0.6 : 0
  return {
    /** Radians either way. */
    rock: 0.058 * shaking * Math.sin(TAU * 4.4 * s),
    hop: 0.13 * shaking * Math.abs(Math.sin(TAU * 2.2 * s)),
    glow: smooth(stretch(ms, 40, 450)) * (1 - smooth(stretch(ms, SHAKE_MS - 100, SHAKE_MS + 700))),
    eyes: smooth(stretch(ms, 60, 240)) * (1 - smooth(stretch(ms, STIR_MS - 500, STIR_MS))),
  }
}

/** Light leaking out between the covers on the three open sides, in rays that come and go. */
export function pageLight() {
  const { left, right, bottom, y } = PAGE_EDGE
  const round = 0.5
  const rim: { x: number; z: number; dx: number; dz: number }[] = []
  const along = (from: number[], to: number[], steps: number) => {
    for (let i = 0; i < steps; i++) {
      const [x, z, dx, dz] = from.map((v, k) => mix(v, to[k], i / steps))
      const length = Math.hypot(dx, dz)
      rim.push({ x, z, dx: dx / length, dz: dz / length })
    }
  }
  const corners = [
    [left, bottom, -0.5, 1],
    [right - round, bottom, 0, 1],
    [right, bottom - round, 1, 0],
    [right, round - bottom, 1, 0],
    [right - round, -bottom, 0, -1],
    [left, -bottom, -0.5, -1],
  ]
  ;[26, 6, 34, 6, 26].forEach((steps, i) => along(corners[i], corners[i + 1], steps))

  // Three rings of points: bright at the paper, golden half-way, gone at the tips of the rays.
  const rings = [
    { color: '#fffce8', alpha: 1 },
    { color: '#ffe285', alpha: 0.6 },
    { color: '#ffcb4d', alpha: 0 },
  ]
  const shape = new BufferGeometry()
  const points = new BufferAttribute(new Float32Array(rim.length * rings.length * 3), 3)
  const tint = new Color()
  // The strap crosses the middle of the fore edge and keeps the light in.
  const clear = ({ x, z }: { x: number; z: number }) =>
    x < right ? 1 : smooth(stretch(Math.abs(z), CLASP_WIDTH / 2, CLASP_WIDTH / 2 + 0.4))
  const colors = rings.flatMap(({ color, alpha }) =>
    rim.flatMap((point) => [...tint.set(color).toArray(), alpha * clear(point)]),
  )
  shape.setAttribute('position', points)
  shape.setAttribute('color', new BufferAttribute(new Float32Array(colors), 4))
  const faces: number[] = []
  for (let ring = 0; ring < rings.length - 1; ring++)
    for (let i = 0; i < rim.length - 1; i++) {
      const a = ring * rim.length + i
      const b = a + rim.length
      faces.push(a, b, a + 1, a + 1, b, b + 1)
    }
  shape.setIndex(faces)
  const material = new MeshBasicMaterial({ transparent: true, vertexColors: true, depthWrite: false, side: DoubleSide })
  const mesh = new Mesh(shape, material)
  mesh.frustumCulled = false
  mesh.visible = false

  function tick(seconds: number, glow: number) {
    mesh.visible = glow > 0.01
    if (!mesh.visible) return
    material.opacity = glow
    rim.forEach(({ x, z, dx, dz }, i) => {
      // Two slow waves running round the edge in opposite directions make broad beams that swell and fade.
      const ray = (0.5 + 0.5 * Math.sin(i * 0.57 + 2.1 * seconds)) * (0.55 + 0.45 * Math.sin(i * 0.31 - 1.6 * seconds))
      const reach = glow * (0.95 + 1.3 * ray)
      points.setXYZ(i, x, y, z)
      points.setXYZ(i + rim.length, x + dx * reach * 0.36, y, z + dz * reach * 0.36)
      points.setXYZ(i + 2 * rim.length, x + dx * reach, y, z + dz * reach)
    })
    points.needsUpdate = true
  }
  return { mesh, tick }
}

const GRAINS = 170
/** The last grain is gone this long after the stir began. */
export const DUST_MS = SHAKE_MS + 2000

/** Gold dust shaken out from between the pages. Where each grain is depends only on the time since the stir began. */
export function goldDust(facing: Quaternion) {
  const root = new Group()
  const shape = new BufferGeometry()
  const rim = Array.from({ length: 8 }, (_, i) => {
    const r = i % 2 ? 0.3 : 1
    return [r * Math.sin((i * TAU) / 8), r * Math.cos((i * TAU) / 8), 0]
  })
  shape.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, ...rim.flat()]), 3))
  shape.setIndex(rim.flatMap((_, i) => [0, ((i + 1) % 8) + 1, i + 1]))
  const grains = new InstancedMesh(shape, new MeshBasicMaterial(), GRAINS)
  grains.frustumCulled = false
  root.add(grains)
  root.visible = false
  const tint = new Color()
  const pose = new Object3D()
  const chance = (i: number, k: number) => (Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1
  const seeds = Array.from({ length: GRAINS }, (_, i) => {
    const [a, b, c, d, e] = [1, 2, 3, 4, 5].map((k) => Math.abs(chance(i, k)))
    grains.setColorAt(i, tint.set(['#ffc21f', '#ffd84a', '#f9a51a', '#fff1b8'][i % 4]))
    const { right, bottom, y } = PAGE_EDGE
    // Most of it pours from the fore edge, the rest from the foot of the book.
    const from = i % 3 ? onShutBook(right, y, mix(-bottom, bottom, a)) : onShutBook(mix(1, right, a), y, bottom)
    return {
      from,
      born: mix(150, SHAKE_MS - 50, b),
      life: mix(1100, 1900, c),
      drift: i % 3 ? mix(0.15, 1.5, d) : mix(-0.8, 0.8, d),
      spring: mix(0.3, 1.7, e),
      size: i % 6 === 0 ? mix(0.17, 0.25, d) : mix(0.05, 0.12, c),
      phase: a * TAU,
    }
  })

  function tick(ms: number) {
    root.visible = ms > 0 && ms < DUST_MS
    if (!root.visible) return
    seeds.forEach(({ from, born, life, drift, spring, size, phase }, i) => {
      const age = (ms - born) / 1000
      const u = (age * 1000) / life
      const alive = u > 0 && u < 1
      pose.position.copy(from)
      if (alive) {
        pose.position.x += drift * age + 0.09 * Math.sin(age * 5 + phase)
        pose.position.y += spring * age - 1.7 * age * age
        pose.position.z += 0.6
      }
      pose.quaternion.copy(facing)
      pose.rotateZ(phase + age * 2)
      const twinkle = 0.65 + 0.35 * Math.sin(age * 13 + phase)
      pose.scale.setScalar(alive ? size * twinkle * Math.min(1, u * 8, (1 - u) * 3) : 0)
      pose.updateMatrix()
      grains.setMatrixAt(i, pose.matrix)
    })
    grains.instanceMatrix.needsUpdate = true
  }
  return { root, tick }
}
