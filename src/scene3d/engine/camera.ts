import * as THREE from 'three'

/** The lens is authored for 16:9 (papercraft formats.md); other shapes keep it on their short side. */
const REF = 16 / 9
const rad = THREE.MathUtils.degToRad

export interface Lens {
  aspect: number
  fovY: number
  /** The frame's height against the 16:9 frame's (the lens blur band scales by 1 / tall). */
  tall: number
  /** How much bigger things look than at 16:9 (the lens blur scales by it). */
  mag: number
}

/**
 * The papercraft harness's lensFor: a frame taller than wide is the 16:9 camera turned upright, brought `closer` so a
 * phone still shows the subject at a readable size.
 */
export function lensFor(aspect: number, fov16x9: number, closer = 1.33): Lens {
  const z = aspect < 1 ? Math.min(1 / aspect, Math.max(1, closer) ** (Math.log(1 / aspect) / Math.log(REF))) : 1
  const ty0 = Math.tan(rad(fov16x9 / 2))
  const ty = aspect >= 1 ? ty0 : ty0 / aspect / z
  return { aspect, fovY: THREE.MathUtils.radToDeg(2 * Math.atan(ty)), tall: ty / ty0, mag: z }
}

export interface Framing {
  /** World points that must all be in frame. */
  points: readonly THREE.Vector3[]
  pitchDeg: number
  yawDeg: number
  fov16x9: number
  closer?: number
  /** Free margins in normalised device units (0 = the frame edge). */
  margin: { x: number; top: number; bottom: number }
}

export interface View {
  position: THREE.Vector3
  target: THREE.Vector3
  lens: Lens
}

const _cam = new THREE.PerspectiveCamera()
const _p = new THREE.Vector3()
const _dir = new THREE.Vector3()
const _up = new THREE.Vector3()
const _right = new THREE.Vector3()

function place(cam: THREE.PerspectiveCamera, target: THREE.Vector3, dir: THREE.Vector3, dist: number) {
  cam.position.copy(target).addScaledVector(dir, dist)
  cam.lookAt(target)
  cam.updateMatrixWorld()
}

function projectedBounds(cam: THREE.PerspectiveCamera, points: readonly THREE.Vector3[]) {
  let x0 = Infinity
  let x1 = -Infinity
  let y0 = Infinity
  let y1 = -Infinity
  let behind = false
  for (const point of points) {
    _p.copy(point).applyMatrix4(cam.matrixWorldInverse)
    if (_p.z > -cam.near) behind = true
    _p.copy(point).project(cam)
    x0 = Math.min(x0, _p.x)
    x1 = Math.max(x1, _p.x)
    y0 = Math.min(y0, _p.y)
    y1 = Math.max(y1, _p.y)
  }
  return { x0, x1, y0, y1, behind }
}

/**
 * The camera position and aim that show every framing point as large as the margins allow, from the framing's pitch
 * and yaw: the distance by bisection, then the aim shifted so the points sit centred in the free area.
 */
export function fitView(framing: Framing, aspect: number): View {
  const lens = lensFor(aspect, framing.fov16x9, framing.closer)
  _cam.fov = lens.fovY
  _cam.aspect = aspect
  _cam.near = 1
  _cam.far = 600
  _cam.updateProjectionMatrix()
  const pitch = rad(framing.pitchDeg)
  const yaw = rad(framing.yawDeg)
  _dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))

  const target = new THREE.Vector3()
  for (const point of framing.points) target.add(point)
  target.divideScalar(Math.max(1, framing.points.length))

  const { margin } = framing
  const fits = (dist: number) => {
    place(_cam, target, _dir, dist)
    const b = projectedBounds(_cam, framing.points)
    return !b.behind && b.x0 >= -1 + margin.x && b.x1 <= 1 - margin.x && b.y0 >= -1 + margin.bottom && b.y1 <= 1 - margin.top
  }

  let dist = 80
  for (let round = 0; round < 5; round += 1) {
    let lo = 4
    let hi = 900
    for (let i = 0; i < 40; i += 1) {
      const mid = (lo + hi) / 2
      if (fits(mid)) hi = mid
      else lo = mid
    }
    dist = hi
    place(_cam, target, _dir, dist)
    // centre the points in the free area by sliding the aim along the camera's own right and up
    const b = projectedBounds(_cam, framing.points)
    const wantY = (margin.bottom - margin.top) / 2
    const dx = (b.x0 + b.x1) / 2
    const dy = (b.y0 + b.y1) / 2 - wantY
    const halfH = Math.tan(rad(lens.fovY / 2)) * dist
    const halfW = halfH * aspect
    _right.setFromMatrixColumn(_cam.matrixWorld, 0)
    _up.setFromMatrixColumn(_cam.matrixWorld, 1)
    target.addScaledVector(_right, dx * halfW).addScaledVector(_up, dy * halfH)
  }
  place(_cam, target, _dir, dist)
  return { position: _cam.position.clone(), target, lens }
}

/** Ease between two views (position and aim; the lens follows the destination). */
export function blendView(a: View, b: View, k: number, out: { position: THREE.Vector3; target: THREE.Vector3 }) {
  out.position.lerpVectors(a.position, b.position, k)
  out.target.lerpVectors(a.target, b.target, k)
}
