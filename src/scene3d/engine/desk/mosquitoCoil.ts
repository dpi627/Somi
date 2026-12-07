import * as THREE from 'three'
import { paperMaterial } from '../../../vendor/papercraft/paperkit-3d.js'
import type { HotspotId, WorldState } from '../../contract'
import type { DeskLayout } from '../deskLayout'
import { greyCylinder } from '../greybox'
import { ringPoints, type HotspotHull, type Kit, type Part } from '../types'
import { tin } from './deskArt'
import { circle, drumFootprint, lyingCard, paperBox } from './deskKit'

/** A paper smoke curl (papercraft paper-life's `curl` cut): a spiral band of one and a half turns, `r` across. */
function curlOutline(r: number): Array<[number, number]> {
  const outer: Array<[number, number]> = []
  const inner: Array<[number, number]> = []
  for (let i = 0; i <= 40; i += 1) {
    const t = i / 40
    const a = t * Math.PI * 3
    const rr = (0.12 + 0.38 * t) * r * 2
    const w = (0.05 + 0.09 * t) * r * 2
    outer.push([Math.cos(a) * rr, Math.sin(a) * rr])
    inner.push([Math.cos(a) * (rr - w), Math.sin(a) * (rr - w)])
  }
  return outer.concat(inner.reverse())
}

const R = 2.3
const TURNS = 3.2
const STAND = { r: R + 0.25, h: 0.18 }
/** The coil's strip: how wide and how thick, and how many slices along it. */
const STRIP = { w: 0.32, h: 0.2, n: 360 }
const INNER = 0.35
const COLOR = { coil: '#5f7a46', char: '#2e2a22', ash: '#bdb6aa' }
/**
 * Smoke: a thread of cream paper curls off the ember, each living `life` seconds and climbing `height` (slowing as it
 * goes), swaying along one slow S-curve that drifts with the air. A running fan bends the whole plume away from it.
 */
const SMOKE = { puffs: 18, life: 9, height: 11, size: [0.22, 1.2] as const }

/** How a puff climbs: quick off the ember, slowing as it cools (0..1 of its life to 0..1 of the plume's height). */
const climb = (k: number) => 1 - (1 - k) ** 1.6
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** The middle of the strip at `p` along it: 0 the outer end where the burning starts, 1 the centre. */
function spiralAt(p: number, out: THREE.Vector3) {
  const t = 1 - p
  const a = t * TURNS * Math.PI * 2
  const r = INNER + t * (R - INNER - STRIP.w / 2)
  return out.set(Math.cos(a) * r, 0, Math.sin(a) * r)
}

/**
 * The coil's strip as one mesh lying on the stand: a flat band following the spiral, with its two walls and its ends.
 * Its index runs slice by slice along each face (top, outer wall, inner wall, then the two ends), so draw groups can
 * give the burnt length the ash material without reprinting anything.
 */
function stripGeometry() {
  const { w, h, n } = STRIP
  const positions: number[] = []
  const normals: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  const c = new THREE.Vector3()
  const next = new THREE.Vector3()
  const across = new THREE.Vector3()
  const up = new THREE.Vector3(0, 1, 0)
  const centres: THREE.Vector3[] = []
  const sides: THREE.Vector3[] = []
  let length = 0
  const along: number[] = []
  for (let i = 0; i <= n; i += 1) {
    spiralAt(i / n, c)
    spiralAt(Math.min(1, (i + 1) / n), next)
    if (i === n) spiralAt((n - 1) / n, next).sub(c).negate().add(c)
    across.copy(next).sub(c).cross(up).normalize()
    if (i > 0) length += c.distanceTo(centres[i - 1])
    centres.push(c.clone())
    sides.push(across.clone())
    along.push(length)
  }
  const strip = (offset: (i: number) => [THREE.Vector3, THREE.Vector3], normal: (i: number) => THREE.Vector3, uv: (i: number, k: number, p: THREE.Vector3) => [number, number]) => {
    const base = positions.length / 3
    for (let i = 0; i <= n; i += 1) {
      const pair = offset(i)
      for (let k = 0; k < 2; k += 1) {
        const p = pair[k]
        positions.push(p.x, p.y, p.z)
        const nn = normal(i)
        normals.push(nn.x, nn.y, nn.z)
        uvs.push(...uv(i, k, p))
      }
      if (i < n) {
        const a = base + i * 2
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      }
    }
  }
  const at = (i: number, side: number, y: number) => centres[i].clone().addScaledVector(sides[i], (side * w) / 2).setY(y)
  // the top, the outer and the inner wall (wound so each faces out)
  strip((i) => [at(i, -1, h), at(i, 1, h)], () => up, (_i, _k, p) => [p.x, p.z])
  strip((i) => [at(i, 1, h), at(i, 1, 0)], (i) => sides[i], (i, k) => [along[i], k ? 0 : h])
  strip((i) => [at(i, -1, 0), at(i, -1, h)], (i) => sides[i].clone().negate(), (i, k) => [along[i], k ? h : 0])
  // the two cut ends: the outer one where the burning starts, the inner one at the clip
  const cap = (i: number, out: THREE.Vector3) => {
    const corners = [at(i, -1, 0), at(i, 1, 0), at(i, 1, h), at(i, -1, h)]
    const normal = new THREE.Vector3().subVectors(corners[1], corners[0]).cross(new THREE.Vector3().subVectors(corners[3], corners[0]))
    const order = normal.dot(out) > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]
    const base = positions.length / 3
    for (const p of corners) {
      positions.push(p.x, p.y, p.z)
      normals.push(out.x, out.y, out.z)
      uvs.push(p.x + p.y, p.z)
    }
    indices.push(...order.map((k) => base + k))
  }
  cap(0, centres[0].clone().sub(centres[1]).normalize())
  cap(n, centres[n].clone().sub(centres[n - 1]).normalize())
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  return { geometry, capStart: n * 6 * 3 }
}

/**
 * The sleep timer as a green mosquito coil on a tin stand. Lit, its ember creeps from the outer end toward the centre
 * with the countdown, leaving pale ash behind a thin charred line, and a thread of smoke curls up from it: how much
 * ash there is says how long is left. With no timer the coil stays whole and unlit.
 */
export function createMosquitoCoil(kit: Kit): Part {
  const root = new THREE.Group()
  root.name = 'mosquito-coil'
  const metal = tin(41, '#80868a')
  root.add(paperBox(kit, drumFootprint(STAND.r, 18), STAND.h, { wall: metal, lid: tin(42, '#6f7477') }, { ppu: 40 }))
  const clip = greyCylinder(kit, 0.07, 0.5, '#9aa0a2', 8)
  clip.position.y = STAND.h
  root.add(clip)

  const { geometry, capStart } = stripGeometry()
  const paperOf = (color: string) => paperMaterial({ color, map: kit.paper.map, normalMap: kit.paper.normalMap, normalScale: 0.5 })
  // ash, the charred line at the ember, the unburnt coil (draw groups pick one per stretch of the strip)
  const strip = new THREE.Mesh(geometry, [paperOf(COLOR.ash), paperOf(COLOR.char), paperOf(COLOR.coil)])
  strip.castShadow = true
  strip.receiveShadow = true
  // on the stand's lid (whose card is centred on the top of its walls)
  strip.position.y = STAND.h + 0.04
  root.add(strip)

  const ember = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff8a3a').multiplyScalar(2.6) }))
  ember.visible = false
  root.add(ember)

  // smoke: cream paper curls, one print shared by every puff
  const puffCard = lyingCard(kit, circle(0.32, 20), (P) => {
    P.fill('#ebe5d8')
    P.draw((g) => {
      g.strokeStyle = '#7d776b'
      g.lineWidth = 0.032
      g.beginPath()
      for (let a = 0; a < Math.PI * 5; a += 0.2) {
        const r = 0.03 + a * 0.017
        const x = Math.cos(a) * r
        const y = Math.sin(a) * r
        if (a === 0) g.moveTo(x, y)
        else g.lineTo(x, y)
      }
      g.stroke()
    })
  }, { ppu: 90, thickness: 0.02, edge: 0.015 }).card
  const curlCard = lyingCard(kit, curlOutline(0.34), (P) => P.fill('#ebe5d8'), { ppu: 90, thickness: 0.02, edge: 0.015 }).card
  const smoke = new THREE.Group()
  smoke.name = 'coil-smoke'
  const puffs = Array.from({ length: SMOKE.puffs }, (_, i) => {
    const puff = new THREE.Group()
    // discs low in the thread, more open curls as it rises and breaks up (every puff keeps its own cut)
    const card = (i % 3 === 2 ? curlCard : puffCard).clone()
    card.rotation.set(0, 0, 0)
    card.position.set(0, 0, 0)
    card.castShadow = false
    puff.add(card)
    smoke.add(puff)
    // not quite evenly spaced: a real thread of smoke comes off the ember in uneven breaths
    return { puff, age: ((i + 0.45 * Math.sin(i * 12.9898)) / SMOKE.puffs) * SMOKE.life, spin: (i % 2 ? 1 : -1) * (0.25 + (i % 4) * 0.08), turn: i * 2.1, jitter: 0.88 + ((i * 37) % 10) / 40 }
  })
  root.add(smoke)
  /** The air across the coil: which way a running fan pushes the smoke (unit, in the coil's frame), and how hard. */
  const away = new THREE.Vector2(0.3, -0.2)
  let draught = 0
  let draughtGoal = 0

  let paintedBurn = -1
  /** Regroups the strip: ash up to just short of the ember, a thin charred stretch at it, green coil beyond. */
  const paintBurn = (burn: number) => {
    const slices = (p: number) => Math.round(THREE.MathUtils.clamp(p, 0, 1) * STRIP.n)
    const ash = slices(burn - 0.012)
    const char = burn > 0 ? slices(burn + 0.004) : ash
    if (Math.abs(burn - paintedBurn) < 0.5 / STRIP.n) return
    paintedBurn = burn
    geometry.clearGroups()
    const face = STRIP.n * 6
    for (let f = 0; f < 3; f += 1) {
      const start = f * face
      geometry.addGroup(start, ash * 6, 0)
      geometry.addGroup(start + ash * 6, (char - ash) * 6, 1)
      geometry.addGroup(start + char * 6, (STRIP.n - char) * 6, 2)
    }
    // the outer end is ash once the burning has started; the inner end is ash only when the coil is spent
    geometry.addGroup(capStart, 6, burn > 0 ? 0 : 2)
    geometry.addGroup(capStart + 6, 6, burn >= 1 ? 0 : 2)
  }
  paintBurn(0)

  const hull: HotspotHull = { object: root, points: [...ringPoints(0, 0, 0, STAND.r, THREE.Vector3), ...ringPoints(0, 0.7, 0, STAND.r, THREE.Vector3)] }
  const emberAt = new THREE.Vector3()
  let burning = false
  let reduced = false

  return {
    root,
    place(layout: DeskLayout) {
      root.position.set(layout.coil.x, 0, layout.coil.z)
      away.set(layout.coil.x - layout.fan.x, layout.coil.z - layout.fan.z).normalize()
    },
    apply(state: WorldState) {
      const { burnFraction, lit } = state.coil
      paintBurn(burnFraction)
      burning = lit && burnFraction < 1
      reduced = state.reducedMotion
      ember.visible = burning
      spiralAt(Math.min(1, burnFraction), emberAt)
      ember.position.set(emberAt.x, STAND.h + 0.04 + STRIP.h, emberAt.z)
      smoke.visible = burning && !reduced
      // still air bends the plume a little; the fan, the harder it runs
      draughtGoal = state.fan.running ? 0.08 + 0.16 * state.fan.level : 0.025
    },
    tick(dt: number, t: number) {
      if (!burning) return
      // the ember breathes a little as the air moves over it
      ember.scale.setScalar(reduced ? 1 : 0.85 + 0.25 * Math.sin(t * 3.1) * Math.sin(t * 1.7))
      if (!smoke.visible) return
      draught += (draughtGoal - draught) * Math.min(1, dt * 0.8)
      for (const p of puffs) {
        p.age = (p.age + dt) % SMOKE.life
        const k = p.age / SMOKE.life
        const h = climb(k) * SMOKE.height
        // one slow S-curve the whole thread follows, wider the higher it climbs, drifting as the air moves
        const swing = 0.04 + 0.085 * h
        const lean = draught * h * h * 0.12
        const x = Math.sin(h * 0.95 - t * 0.55) * swing + Math.sin(h * 2.3 - t * 1.3) * swing * 0.25 + away.x * lean
        const z = Math.cos(h * 0.7 - t * 0.4) * swing * 0.6 + away.y * lean
        p.puff.position.set(ember.position.x + x, ember.position.y + 0.12 + h, ember.position.z + z)
        // a thin thread off the ember swelling into wide curls, then curling away to nothing
        const size = (SMOKE.size[0] + (SMOKE.size[1] - SMOKE.size[0]) * k) * p.jitter * smooth(0, 0.05, k) * (1 - smooth(0.74, 1, k))
        p.puff.scale.setScalar(Math.max(0.001, size))
        // each curl faces the lens, turning slowly about its own middle
        p.puff.quaternion.copy(kit.camera.quaternion)
        p.puff.rotateZ(t * p.spin + p.turn)
      }
    },
    *hulls(): Iterable<readonly [HotspotId, HotspotHull]> {
      yield ['coil', hull]
    },
  }
}
