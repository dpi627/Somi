import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/** Local coordinates throughout: the page lies in XZ, with +Z towards the reader. */
export function group(parent: Object3D, x = 0, y = 0, z = 0, size = 1) {
  const node = new Group()
  node.position.set(x, y, z)
  node.scale.setScalar(size)
  parent.add(node)
  return node
}

export function toys() {
  const ball = new SphereGeometry(1, 20, 14)
  const bead = new SphereGeometry(1, 10, 7)
  const block = new BoxGeometry()
  const timber = new RoundedBoxGeometry(1, 1, 1, 2, 0.13)
  const can = new CylinderGeometry(1, 1, 1, 20)
  const ring = new TorusGeometry(1, 0.12, 8, 28)
  const material = new MeshStandardMaterial({ roughness: 0.83 })
  const parts = new Map<BufferGeometry, { pose: Object3D; color: string }[]>()
  function add(
    geo: BufferGeometry,
    p: Object3D,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const pose = new Object3D()
    pose.position.set(x, y, z)
    pose.scale.set(w, h, d)
    p.add(pose)
    if (!parts.has(geo)) parts.set(geo, [])
    parts.get(geo)!.push({ pose, color })
    return pose
  }
  function orb(p: Object3D, c: string, x: number, y: number, z: number, w: number, h = w, d = w) {
    return add(Math.max(w, h, d) < 0.19 ? bead : ball, p, c, x, y, z, w, h, d)
  }
  function box(
    p: Object3D,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rounded = true,
  ) {
    return add(rounded ? timber : block, p, c, x, y, z, w, h, d)
  }
  function tube(p: Object3D, c: string, x: number, y: number, z: number, r: number, h: number, end = r) {
    return add(can, p, c, x, y, z, r, h, end)
  }
  function rod(p: Object3D, c: string, a: number[], b: number[], r: number) {
    const from = new Vector3(...a),
      to = new Vector3(...b)
    const mid = from.clone().lerp(to, 0.5)
    const line = tube(p, c, mid.x, mid.y, mid.z, r, from.distanceTo(to))
    line.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), to.sub(from).normalize())
  }
  function hoop(p: Object3D, c: string, x: number, y: number, z: number, r: number) {
    return add(ring, p, c, x, y, z, r, r, r)
  }
  /** Bake static decorations by primitive. Hundreds of individual petals cost one draw call. */
  function bake(root: Group) {
    root.updateMatrixWorld(true)
    const inv = root.matrixWorld.clone().invert()
    const tint = new Color()
    for (const [geo, batch] of parts) {
      const mesh = new InstancedMesh(geo, material, batch.length)
      batch.forEach(({ pose, color }, i) => {
        mesh.setMatrixAt(i, pose.matrixWorld.premultiply(inv))
        mesh.setColorAt(i, tint.set(color))
      })
      mesh.castShadow = mesh.receiveShadow = true
      root.add(mesh)
    }
    for (const child of [...root.children]) if (!(child instanceof Mesh)) root.remove(child)
    parts.clear()
  }
  return { orb, box, tube, rod, hoop, bake, add }
}

export type Toys = ReturnType<typeof toys>

export function release(root: Object3D) {
  const geometries = new Set<BufferGeometry>()
  const materials = new Set<Mesh['material']>()
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return
    geometries.add(object.geometry)
    materials.add(object.material)
    if (object instanceof InstancedMesh) object.dispose()
  })
  geometries.forEach((geo) => geo.dispose())
  materials.forEach((mat) => (Array.isArray(mat) ? mat.forEach((m) => m.dispose()) : mat.dispose()))
  root.removeFromParent()
}
