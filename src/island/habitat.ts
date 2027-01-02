import { Group, type Object3D } from 'three'
import type { TrackId } from '../types/somi'
import type { Island } from './preferences'
import {
  awning,
  lantern,
  picnic,
  PICNIC,
  PICNIC_TURN,
  pineSkirt,
  seashore,
  stationery,
  stringLights,
  terrain,
  wetland,
} from './habitatDetails'
import { spring } from './easing'
import { group, toys, type Toys } from './toys'

/** Height of the grass above the page. */
const LAND_Y = 0.45

const seasons = {
  spring: ['#9ed653', '#34a86c', '#76c646', '#ffa2b5', '#fff2df'],
  summer: ['#8bd147', '#1b996e', '#51bb59', '#a1da34', '#ffdc2f'],
  autumn: ['#e9b443', '#bc4934', '#f78927', '#ffb226', '#fff0bf'],
  winter: ['#eaf6ff', '#257e78', '#69c6c3', '#f5fafc', '#ff7076'],
}

function cottage(t: Toys, p: Group, roof: string) {
  const { box, orb, hoop, tube } = t
  const butter = '#ffdf91',
    wood = '#a05032'
  const tile = roof === '#398fae' ? '#5aaec5' : roof === '#198775' ? '#3dab88' : '#ff8545'
  box(p, butter, 0, 0.73, 0, 2.18, 1.46, 1.79)
  box(p, '#c76a3c', 0, 0.12, 0, 2.28, 0.25, 1.9)
  box(p, butter, 0, 1.32, 0, 1.57, 1.57, 1.78, false).rotation.z = Math.PI / 4
  for (const s of [-1, 1]) {
    const half = group(p, 0.65 * s, 1.9, 0)
    half.rotation.z = -s * 0.76
    box(half, wood, 0, -0.13, 0, 1.95, 0.21, 2.28)
    for (let i = 0; i < 9; i++) box(half, i % 2 ? roof : tile, 0, 0.055, i * 0.263 - 1.06, 2.02, 0.29, 0.34)
    orb(p, '#ffa742', 0.88 * s, 1.22, 0.89, 0.12)
  }
  tube(p, roof === '#f35b36' ? '#bd4437' : roof, 0, 2.56, 0, 0.164, 2.49).rotation.x = Math.PI / 2
  box(p, '#bd6145', 0.69, 2.37, -0.45, 0.45, 0.94, 0.48)
  box(p, '#753e3a', 0.69, 2.82, -0.45, 0.59, 0.2, 0.59)
  orb(p, '#ffe686', 0, 1.69, 0.921, 0.29, 0.29, 0.04)
  hoop(p, wood, 0, 1.69, 0.95, 0.306)
  box(p, wood, 0, 1.69, 0.96, 0.057, 0.55, 0.06)
  box(p, wood, 0, 1.69, 0.96, 0.55, 0.057, 0.06)
  box(p, wood, -0.35, 0.5, 0.92, 0.81, 1.1, 0.13)
  orb(p, wood, -0.35, 1, 0.92, 0.406, 0.404, 0.066)
  box(p, '#2c998c', -0.35, 0.48, 1, 0.64, 0.98, 0.067)
  orb(p, '#2c998c', -0.35, 0.94, 1, 0.32, 0.32, 0.04)
  orb(p, '#ffc24c', -0.12, 0.56, 1.081, 0.075)
  orb(p, '#ffed99', -0.35, 1, 1.044, 0.16, 0.16, 0.02)
  box(p, wood, 0.56, 0.8, 0.92, 0.65, 0.64, 0.09)
  box(p, '#fff779', 0.56, 0.8, 0.97, 0.51, 0.51, 0.03)
  box(p, wood, 0.56, 0.8, 1, 0.05, 0.51, 0.04)
  box(p, wood, 0.56, 0.8, 1, 0.51, 0.05, 0.05)
  box(p, wood, 0.56, 0.46, 1, 0.76, 0.11, 0.23)
  for (const x of [-1.1, 1.1]) {
    box(p, wood, x, 0.78, 0, 0.04, 0.72, 0.83)
    box(p, '#ffdf74', x * 1.02, 0.78, 0, 0.026, 0.58, 0.67)
    box(p, wood, x * 1.04, 0.78, 0, 0.03, 0.61, 0.06)
  }
}

function lighthouse(t: Toys, p: Group) {
  const { tube, orb, box } = t
  for (let i = 0; i < 4; i++) tube(p, i % 2 ? '#ed6042' : '#fff2d3', 0, 0.31 + i * 0.61, 0, 0.72 - i * 0.07, 0.62)
  tube(p, '#23667b', 0, 2.44, 0, 0.69, 0.16)
  tube(p, '#ffec7c', 0, 2.83, 0, 0.42, 0.7)
  for (const x of [-0.31, 0.31]) for (const z of [-0.31, 0.31]) tube(p, '#30657d', x, 2.83, z, 0.048, 0.7)
  orb(p, '#e84735', 0, 3.09, 0, 0.64, 0.31, 0.64)
  orb(p, '#ffb546', 0, 3.417, 0, 0.108)
  box(p, '#247281', 0, 0.37, 0.679, 0.48, 0.82, 0.15)
  orb(p, '#214962', 0, 1.6, 0.576, 0.18, 0.19, 0.06)
}

function windmill(t: Toys, p: Group) {
  const { tube, orb, box } = t
  tube(p, '#ffe7af', 0, 1, 0, 0.76, 2)
  orb(p, '#ed663e', 0, 2, 0, 0.9, 0.82, 0.9)
  box(p, '#814032', 0, 0.4, 0.74, 0.5, 0.93, 0.1)
  for (let i = 0; i < 4; i++) {
    const arm = group(p, 0, 2.13, 1)
    arm.rotation.z = (i * Math.PI) / 2 + 0.53
    box(arm, '#a74e29', 0, 0.77, 0, 0.09, 1.55, 0.09)
    box(arm, '#fff6d5', 0.15, 1, 0, 0.31, 1.05, 0.06)
  }
  orb(p, '#f1982e', 0, 2.13, 1.06, 0.25)
}

/** The house, lighthouse or windmill, and everything fixed to its walls. */
function homestead(land: Group, id: TrackId) {
  const base = group(land, -1.69, 0, -0.94, id === 'starry-paddies' ? 0.92 : 1.02)
  base.rotation.y = 0.34
  return base
}

/**
 * The few things that belong to one album: an awning and a stack of books for work, a lantern for sleep. Each pops up
 * from where it stands, so changing albums never rebuilds the page.
 */
export function albumProps(id: TrackId) {
  const root = new Group()
  const land = group(root, 0, LAND_Y)
  const sea = id === 'moon-tide',
    field = id === 'starry-paddies'
  const ground = { 'cloud-forest': 0.075, 'firefly-creek': 0.192, 'moon-tide': 0.131 } as Partial<Record<TrackId, number>>
  const prop = (parent: Group, x: number, y: number, z: number, build: (kit: Toys, p: Group) => void) => {
    const p = group(parent, x, y, z)
    const kit = toys()
    build(kit, p)
    kit.bake(p)
    return p
  }
  const work = [prop(land, 1.786, ground[id] ?? 0.009, 0.741, (kit, p) => stationery(kit, p, sea))]
  const sleep: Group[] = []
  if (!sea && !field) work.push(prop(homestead(land, id), 0.565, 1.29, 0.93, awning))
  if (id === 'cloud-forest') {
    const blanket = group(land, ...PICNIC)
    blanket.rotation.y = PICNIC_TURN
    sleep.push(prop(blanket, 0.916, 0.052, -0.251, lantern))
  }
  /** 0 shows the sleep album's things, 1 the work album's. The first lot is gone before the second arrives. */
  function show(album: number) {
    for (const [props, u] of [
      [work, album * 2 - 1],
      [sleep, 1 - album * 2],
    ] as const) {
      for (const p of props) {
        p.visible = u > 0.02
        p.scale.setScalar(Math.max(0.001, spring(Math.min(1, u))))
      }
    }
  }
  return { root, show }
}

export function habitat(id: TrackId, island: Island) {
  const root = new Group()
  const kit = toys()
  const { orb, box, tube, rod } = kit
  const [grass, deep, green, crown, petal] = seasons[island.season]
  const snow = island.season === 'winter'
  const sea = id === 'moon-tide',
    creek = id === 'firefly-creek',
    field = id === 'starry-paddies',
    bamboo = id === 'bamboo-rain'
  const wood = '#a85e32'
  // A rolled lip of moss follows the top of the pages.
  kit.add(terrain(), root, sea ? '#ffe09b' : field ? '#efcf5d' : grass, 0, 0.28, 0, 1, 0.35, 1)
  const land = group(root, 0, LAND_Y)
  const base = homestead(land, id)
  if (sea) lighthouse(kit, base)
  else if (field) windmill(kit, base)
  else cottage(kit, base, bamboo ? '#198775' : creek ? '#398fae' : '#f35b36')

  const skirt = sea ? null : pineSkirt()
  function tree(x: number, z: number, size: number, round = false) {
    const p = group(land, x, 0, z, size)
    tube(p, wood, 0, 0.65, 0, 0.17, 1.37)
    if (round) {
      rod(p, wood, [0, 0.7, 0], [0.47, 1.36, 0], 0.115)
      rod(p, wood, [0, 0.82, 0], [-0.52, 1.51, 0.05], 0.11)
      const tint = creek ? green : crown
      orb(p, tint, -0.44, 1.89, 0, 0.68, 0.68, 0.73)
      orb(p, tint, 0.43, 1.75, 0.03, 0.69, 0.72, 0.69)
      orb(p, tint, 0.05, 2.3, 0, 0.86, 0.77, 0.8)
      orb(p, tint, -0.11, 1.99, 0.4, 0.66, 0.59, 0.56)
      for (let i = 0; i < 10; i++) {
        const a = i * 2.4
        orb(
          p,
          i % 2 ? petal : '#ff6272',
          0.78 * Math.cos(a),
          2.02 + 0.48 * Math.sin(a),
          0.83 - 0.28 * Math.abs(Math.cos(a)),
          0.084,
        )
      }
    } else if (skirt) {
      for (let i = 0; i < 3; i++) {
        const r = 0.929 - 0.143 * i
        kit.add(skirt, p, i % 2 ? green : deep, 0, 1.204 + i * 0.636, 0, r, 0.775, r).rotation.y = i * 0.336
        if (snow)
          kit.add(skirt, p, '#fffcfc', 0, 1.389 + i * 0.636, 0, r * 0.944, 0.68, r * 0.944).rotation.y = i * 0.336
      }
    }
  }
  function bloom(p: Object3D, x: number, y: number, z: number, c: string, size: number) {
    const f = group(p, x, y, z, size)
    f.rotation.x = -0.44
    for (let j = 0; j < 5; j++) {
      const a = (j * 2 * Math.PI) / 5
      orb(f, c, 0.11 * Math.cos(a), 0.11 * Math.sin(a), 0, 0.097, 0.096, 0.062)
    }
    orb(f, '#ffac18', 0, 0, 0.06, 0.092)
  }
  function mushroom(x: number, z: number, size: number) {
    const f = group(land, x, 0, z, size)
    tube(f, '#ffedc2', 0, 0.22, 0, 0.115, 0.46)
    orb(f, '#f75135', 0, 0.48, 0, 0.345, 0.285, 0.345)
    for (let i = 0; i < 5; i++) orb(f, '#fff8db', 0.267 * Math.sin(i * 1.25), 0.635, 0.267 * Math.cos(i * 1.25), 0.062)
  }
  if (!sea) {
    tree(-3.43, -1.49, 1.05)
    tree(-3.98, -0.38, 0.66)
  }
  if (sea) {
    seashore(kit, land, green, deep)
  } else if (bamboo) {
    for (let i = 0; i < 10; i++) {
      const p = group(land, i * 0.412 + 0.05, 0, -1.69 + 0.24 * Math.cos(i * 5), 0.865 + 0.147 * Math.sin(i * 33))
      p.rotation.z = 0.139 * Math.sin(i)
      for (let j = 0; j < 4; j++) {
        const y = 0.4 + j * 0.78,
          s = (j + i) % 2 ? 1 : -1
        tube(p, green, 0, y, 0, 0.108, 0.82)
        tube(p, deep, 0, y - 0.4, 0, 0.124, 0.078)
        orb(p, deep, 0.226 * s, y, 0, 0.369, 0.091, 0.165).rotation.z = 0.51 * s
        orb(p, deep, 0.189 * s, y - 0.16, 0.097, 0.296, 0.069, 0.105).rotation.z = -0.18 * s
      }
    }
    tree(3.82, -0.16, 0.631)
  } else {
    if (!field) tree(1.12, -1.75, 0.84)
    tree(3.01, -1.29, field ? 0.98 : 1.19, true)
    tree(3.82, -0.62, 0.76)
    tree(-0.18, -2, 0.84)
  }
  if (sea || creek) {
    orb(land, sea ? '#f2fff3' : '#60ccaf', 0.851, 0.004, 0.774, 2.167, 0.069, 1.637)
    orb(land, sea ? '#62eced' : '#5ce4c0', 0.851, 0.031, 0.774, 2.031, 0.061, 1.532)
    orb(land, sea ? '#2bbee1' : '#27b6ac', 0.851, 0.056, 0.774, 1.749, 0.05, 1.352)
    if (creek) wetland(kit, land, green)
    for (let i = 0; i < 9; i++) {
      orb(land, '#dafff2', -0.51 + i * 0.309, 0.101, 1.635 + 0.265 * Math.sin(i * 4), 0.095, 0.022, 0.041)
    }
  } else {
    for (let i = 0; i < 5; i++) orb(land, '#ffdb92', -1.82 + 0.29 * i, 0.005, 0.31 + i * 0.46, 0.39, 0.076, 0.216)
    if (!bamboo && !field) picnic(kit, land)
  }
  // Edging at the front of the cottage.
  for (let i = 0; i < 5; i++) {
    box(land, '#ffd088', -4.07 + i * 0.43, 0.33, 0.68, 0.16, 0.72, 0.18)
  }
  box(land, '#eb9d5a', -3.21, 0.35, 0.63, 2.08, 0.175, 0.16)
  if (field)
    for (let i = 0; i < 48; i++) {
      const x = (i % 12) * 0.31 - 0.09,
        z = -1.644 + Math.floor(i / 12) * 0.476
      const h = 0.77 + 0.17 * Math.sin(i * 123)
      tube(land, '#e29e25', x, h / 2, z, 0.027, h)
      orb(land, i % 2 ? '#ffaf0f' : '#f08817', x, h, z, 0.095, 0.27, 0.086).rotation.z = -0.36
      orb(land, green, x + 0.097, h * 0.58, z, 0.072, 0.26, 0.073).rotation.z = -0.604
    }
  for (const side of [-1, 1]) {
    for (let j = 0; j < (sea ? 3 : 8); j++) {
      const x = side * (3.35 + 0.54 * Math.cos(j * 3)),
        z = -0.48 + j * 0.3
      const r = 0.41 + 0.16 * Math.sin(j * 244)
      orb(land, j % 2 ? deep : green, x, 0.27, z, r, r * 1.15, r)
    }
    for (let j = 0; j < 14 && !sea; j++) {
      const x = side * (1.693 + j * 0.162),
        z = 1.71 + 0.273 * Math.cos(j * 64)
      const y = 0.081 + 0.097 * (1 + Math.cos(j * 45))
      orb(land, green, x, y, z, 0.24, 0.3, 0.25)
      bloom(
        land,
        x,
        y + 0.25,
        z + 0.15,
        j % 3 === 0 ? '#ff5e64' : j % 3 === 1 ? '#ffda24' : '#fff8e0',
        0.63 + 0.35 * Math.cos(j * 33),
      )
    }
    for (let i = 0; i < 7; i++) {
      const x = side * (0.178 + i * 0.357),
        z = 1.844 + 0.282 * Math.sin(i * 42)
      if ((sea || creek) && x > -0.61) continue
      if (i === 3 || i === 5 || (x < -0.472 && x > -0.86)) continue
      for (const s of [-1, 1])
        orb(land, i % 2 ? green : deep, x + 0.052 * s, 0.088, z, 0.051, 0.133, 0.061).rotation.z = -0.528 * s
    }
  }
  if (!sea) {
    if (!creek) {
      mushroom(2.68, 1.15, 0.885)
      mushroom(2.321, 1.345, 0.59)
    }
    mushroom(-2.35, 1.13, 0.85)
  }
  if (!field && !sea) stringLights(kit, land, base)
  kit.bake(root)
  return root
}
