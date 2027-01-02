import { CylinderGeometry, SphereGeometry, Vector3, type Group } from 'three'
import { group, type Toys } from './toys'

/** A squarish island with a soft rolled edge and a wavy coastline. */
export function terrain() {
  const mesh = new CylinderGeometry(1, 1, 1, 88, 8)
  const points = mesh.attributes.position
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      z = points.getZ(i)
    if (x === 0 && z === 0) continue
    const a = Math.atan2(z, x)
    const lip = points.getY(i) * Math.PI
    const radius = (1 + 0.012 * Math.sin(13 * a) + 0.008 * Math.cos(23 * a)) / (x ** 8 + z ** 8) ** 0.125
    const inset = 0.156 * (1 - Math.cos(lip))
    points.setXYZ(i, x * radius * (4.47 - inset), Math.sin(lip) / 2, z * radius * (2.45 - inset))
  }
  mesh.computeVertexNormals()
  return mesh
}

/** Each branch skirt shares a single rounded, scalloped cone. */
export function pineSkirt() {
  const mesh = new SphereGeometry(1, 40, 12)
  const points = mesh.attributes.position
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      y = points.getY(i),
      z = points.getZ(i)
    const scallop = Math.sin(8 * Math.atan2(z, x)) * (1 - y * y)
    const radius = 0.89 - 0.52 * y + 0.065 * scallop
    points.setXYZ(i, x * radius, y + 0.11 * scallop, z * radius)
  }
  mesh.computeVertexNormals()
  return mesh
}

export function stringLights(t: Toys, p: Group, chimney: Group) {
  const { tube, orb, rod } = t
  const wood = '#94512e'
  // The chimney and the post are in different local coordinate systems.
  tube(chimney, wood, 0.69, 3.08, -0.45, 0.049, 0.42)
  orb(chimney, '#ffbd40', 0.69, 3.29, -0.45, 0.084)
  tube(p, wood, 2.26, 1.62, -0.48, 0.053, 3.24)
  orb(p, '#ffbd40', 2.26, 3.27, -0.48, 0.088)
  const start = p.worldToLocal(chimney.localToWorld(new Vector3(0.69, 3.21, -0.45)))
  let last = start.toArray()
  for (let i = 1; i <= 14; i++) {
    const u = i / 14
    const x = start.x + (2.26 - start.x) * u
    const y = start.y + (3.18 - start.y) * u - 2.14 * u * (1 - u)
    const z = start.z + (-0.48 - start.z) * u
    rod(p, wood, last, [x, y, z], 0.019)
    if (i % 2 === 0 && i < 14) {
      tube(p, wood, x, y - 0.068, z, 0.041, 0.15)
      orb(p, i % 4 === 2 ? '#ffec70' : '#fff7b9', x, y - 0.19, z, 0.108, 0.13, 0.108)
    }
    last = [x, y, z]
  }
}

export const PICNIC = [0.83, 0.035, 0.84] as const
export const PICNIC_TURN = -0.113

export function picnic(t: Toys, p: Group) {
  const { box } = t
  const blanket = group(p, ...PICNIC)
  blanket.rotation.y = PICNIC_TURN
  box(blanket, '#f57657', 0, 0, 0, 2.89, 0.065, 1.58)
  for (let i = -4; i <= 4; i++) {
    box(blanket, '#ffb59a', i * 0.317, 0.034, 0, 0.126, 0.008, 1.56)
    for (const s of [-1, 1]) box(blanket, '#ffecb4', i * 0.317, 0.008, s * 0.818, 0.077, 0.033, 0.112)
  }
  for (let i = -2; i <= 2; i++) box(blanket, '#ffdec3', 0, 0.04, i * 0.31, 2.85, 0.007, 0.119)
}

/** The lantern on the picnic blanket, lit for the night. */
export function lantern(t: Toys, lamp: Group) {
  const { orb, tube, hoop } = t
  const metal = '#35635c'
  tube(lamp, metal, 0, 0.076, 0, 0.232, 0.157)
  tube(lamp, '#ffce49', 0, 0.159, 0, 0.246, 0.066)
  orb(lamp, '#ffef84', 0, 0.398, 0, 0.211, 0.27, 0.211)
  for (const s of [-1, 1]) tube(lamp, metal, s * 0.212, 0.383, 0, 0.023, 0.441)
  orb(lamp, metal, 0, 0.632, 0, 0.242, 0.129, 0.242)
  hoop(lamp, metal, 0, 0.806, 0, 0.144)
  orb(lamp, '#ffac3f', 0, 0.709, 0, 0.078)
}

/** A striped shade over the cottage window, hung from the wall. */
export function awning(t: Toys, p: Group) {
  for (let i = 0; i < 6; i++)
    t.box(p, i % 2 ? '#fff3b7' : '#ee6542', i * 0.13 - 0.325, -0.1, 0.2, 0.14, 0.09, 0.59).rotation.x = 0.35
}

/** Books and a pencil pot for the working day, on a plank where there is only water. */
export function stationery(t: Toys, p: Group, plank: boolean) {
  const { box, tube } = t
  if (plank) box(p, '#a85e32', 0.039, -0.081, -0.203, 1.179, 0.146, 1.182)
  for (let j = 0; j < 3; j++)
    box(p, ['#f98335', '#fff4b6', '#2587a1'][j], 0, 0.089 + 0.18 * j, 0, 0.58, 0.17, 0.53).rotation.y = j * 0.38
  tube(p, '#ffe361', 0.368, 0.22, -0.36, 0.19, 0.45)
  for (let i = 0; i < 3; i++)
    tube(p, ['#e24c42', '#5c52bc', '#1aa0a0'][i], 0.298 + i * 0.08, 0.56, -0.36, 0.034, 0.61).rotation.z =
      0.32 - i * 0.32
}

export function wetland(t: Toys, p: Group, green: string) {
  const { orb, tube, box } = t
  const dock = group(p, 2.073, 0.092, 0.54)
  dock.rotation.y = -0.14
  for (let i = 0; i < 5; i++) box(dock, i % 2 ? '#d58247' : '#ef9a5a', (i - 2) * 0.31, 0.04, 0, 0.29, 0.106, 0.94)
  for (const x of [-0.6, 0.6]) {
    tube(dock, '#975536', x, 0.081, 0.389, 0.088, 0.411)
    tube(dock, '#975536', x, 0.279, -0.39, 0.092, 0.771)
    tube(dock, '#ffda92', x, 0.68, -0.39, 0.106, 0.047)
  }
  box(dock, '#ba7344', 0, 0.54, -0.39, 1.33, 0.116, 0.121)
  for (let i = 0; i < 6; i++) {
    const x = i < 3 ? -0.601 + i * 0.26 : 0.752 + (i - 3) * 0.35
    const z = 1.47 + 0.326 * Math.sin(i * 33)
    orb(p, green, x, 0.112, z, 0.264, 0.041, 0.2)
    if (i % 3 === 1) {
      for (let k = 0; k < 5; k++) {
        const a = (k * 2 * Math.PI) / 5
        orb(p, '#ff94b4', x + 0.091 * Math.sin(a), 0.18, z + 0.091 * Math.cos(a), 0.083, 0.12, 0.083)
      }
      orb(p, '#ffda29', x, 0.251, z, 0.072)
    }
  }
  for (let i = 0; i < 8; i++) {
    const x = 2.322 + i * 0.122
    const h = 0.657 + 0.248 * Math.sin(i * 133)
    tube(p, green, x, h / 2, 1.27, 0.029, h)
    orb(p, '#a35225', x, h, 1.27, 0.074, 0.208, 0.073)
  }
}

export function seashore(t: Toys, p: Group, green: string, deep: string) {
  const { tube, orb, rod, hoop, box } = t
  function palm(x: number, z: number, scale: number, side: number) {
    const tree = group(p, x, 0, z, scale)
    tree.rotation.z = side * 0.14
    tube(tree, '#b66735', 0, 1.16, 0, 0.147, 2.34)
    for (let i = 0; i < 6; i++) tube(tree, '#db9050', 0, 0.38 + i * 0.302, 0, 0.156, 0.081)
    for (let i = 0; i < 7; i++) {
      const frond = group(tree, 0, 2.33, 0)
      frond.rotation.y = (i * 2 * Math.PI) / 7
      const color = i % 2 ? green : deep
      orb(frond, color, 0.423, 0.092, 0, 0.611, 0.146, 0.285).rotation.z = 0.244
      orb(frond, color, 0.989, 0.072, 0, 0.501, 0.122, 0.263).rotation.z = -0.571
    }
    for (let i = 0; i < 3; i++)
      orb(tree, '#aa542d', 0.245 * Math.cos(i * 2.09), 2.083, 0.245 * Math.sin(i * 2.09), 0.242)
  }
  palm(3.115, -1.307, 1.244, 1)
  palm(3.721, -0.146, 0.725, -1)
  palm(-3.398, -0.986, 0.874, -1)
  const buoy = group(p, -2.761, 0.446, 0.962)
  buoy.rotation.y = 0.282
  hoop(buoy, '#fb6438', 0, 0, 0, 0.401)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.565
    const pt = (b: number) => [0.401 * Math.cos(b), 0.401 * Math.sin(b), 0]
    rod(buoy, '#fff6e4', pt(a - 0.24), pt(a + 0.24), 0.071)
  }
  for (const [x, z] of [
    [-3.4, 1.588],
    [2.94, 1.196],
    [1.918, 1.839],
    [-1.9, 1.954],
  ]) {
    for (let j = 0; j < 5; j++) {
      const a = (j * 2 * Math.PI) / 5 + x
      orb(p, '#ff7656', x + 0.136 * Math.sin(a), 0.061, z + 0.136 * Math.cos(a), 0.082, 0.062, 0.153).rotation.y = a
    }
  }
  const fort = group(p, 3.41, 0, 0.683, 0.86)
  fort.rotation.y = -0.26
  const sand = '#e8a657'
  box(fort, sand, 0, 0.231, 0, 1.191, 0.461, 0.511)
  box(fort, '#a2592c', 0, 0.108, 0.265, 0.265, 0.216, 0.061)
  orb(fort, '#a2592c', 0, 0.216, 0.265, 0.133, 0.133, 0.03)
  for (const s of [-1, 1]) {
    tube(fort, '#ffbd63', s * 0.456, 0.363, 0, 0.244, 0.724)
    for (const d of [-1, 1])
      for (const k of [-1, 1]) {
        box(fort, '#ffbd63', s * 0.456 + d * 0.111, 0.754, k * 0.111, 0.136, 0.196, 0.136)
      }
  }
  tube(fort, '#874630', 0, 0.966, 0, 0.024, 1.064)
  box(fort, '#ff5446', 0.206, 1.367, 0, 0.424, 0.25, 0.051)
}
