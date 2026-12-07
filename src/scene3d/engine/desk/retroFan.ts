import * as THREE from 'three'
import { fanSpinSeconds } from '../../../bedside/RetroFan'
import type { NoiseType } from '../../../types/somi'
import type { Outline, Paint } from '../../../vendor/papercraft/paperkit-2d.js'
import type { HotspotId, WorldState } from '../../contract'
import type { DeskLayout } from '../deskLayout'
import { greyCylinder } from '../greybox'
import { CORE } from '../palette'
import { boxCorners, type HotspotHull, type Kit, type Part } from '../types'
import { tin } from './deskArt'
import { boxFootprint, circle, drumFootprint, paperBox, standingCard } from './deskKit'

const ENAMEL = '#7fa08a'
const BASE = { w: 3.6, d: 2.6, h: 0.8 }
const HEAD = { y: 4.6, z: -0.1, tilt: -0.12, guard: 2.05 }
/** The piano-key switches along the front of the base, left to right. */
const KEYS: ReadonlyArray<{ type: NoiseType; color: string; x: number }> = [
  { type: 'off', color: '#e8dcc4', x: -0.75 },
  { type: 'pink', color: '#dfa3a0', x: 0 },
  { type: 'brown', color: '#8a5a3a', x: 0.75 },
]
const KEY = { w: 0.62, d: 0.55, h: 0.3, z: 0.72, sink: 0.22 }
const PILOT = { x: 1.42, z: 0.72, r: 0.13 }

/** Enamel: the fan's soft green, with a cream pinstripe along the foot of a wall. */
function enamel(stripe: boolean): Paint {
  return (P) => {
    P.fill(ENAMEL)
    if (stripe) {
      P.draw((g) => {
        const { x0, x1, y0 } = P.box
        g.fillStyle = CORE
        g.globalAlpha = 0.7
        g.fillRect(x0, y0 + 0.16, x1 - x0, 0.05)
        g.globalAlpha = 1
      })
    }
    P.innerShade('#1e3428', { alpha: 0.3, blurPx: 10 })
  }
}

/** A blade: a paddle from the hub widening to a round tip, standing along +y. */
function bladeOutline(): Outline {
  const pts: Outline = [
    [-0.14, 0.3],
    [0.14, 0.3],
    [0.42, 1.0],
    [0.52, 1.45],
  ]
  for (let i = 1; i < 12; i += 1) {
    const a = (i / 12) * Math.PI
    pts.push([Math.cos(a) * 0.52, 1.45 + Math.sin(a) * 0.4])
  }
  pts.push([-0.52, 1.45], [-0.42, 1.0])
  return pts
}

/** The guard's openings: two rings of windows between sixteen spokes. */
function guardHoles(): Outline[] {
  const holes: Outline[] = []
  const spokes = 16
  for (const [r0, r1] of [
    [0.5, 1.16],
    [1.27, 1.9],
  ] as const) {
    for (let j = 0; j < spokes; j += 1) {
      const gap = 0.08
      const a0 = (j / spokes) * Math.PI * 2 + gap / r0 / 2
      const a1 = ((j + 1) / spokes) * Math.PI * 2 - gap / r0 / 2
      const hole: Outline = []
      for (let k = 0; k <= 4; k += 1) {
        const a = a0 + ((a1 - a0) * k) / 4
        hole.push([Math.cos(a) * r0, Math.sin(a) * r0])
      }
      for (let k = 4; k >= 0; k -= 1) {
        const a = a0 + ((a1 - a0) * k) / 4
        hole.push([Math.cos(a) * r1, Math.sin(a) * r1])
      }
      holes.push(hole)
    }
  }
  return holes
}

/**
 * The soft noise bed as an old enamel desk fan: piano-key switches along its base (the pressed one shows off, pink or
 * brown), an amber pilot lamp lit while a bed sounds, a wire guard and three paper blades that turn while a noise
 * bed plays, a little brisker as it is raised.
 */
export function createRetroFan(kit: Kit): Part {
  const root = new THREE.Group()
  root.name = 'retro-fan'
  root.add(paperBox(kit, boxFootprint(BASE.w, BASE.d), BASE.h, { wall: enamel(true), lid: enamel(false) }, { ppu: 40 }))

  const keys = KEYS.map((key) => {
    const holder = new THREE.Group()
    holder.position.set(key.x, BASE.h, KEY.z)
    holder.add(paperBox(kit, boxFootprint(KEY.w, KEY.d), KEY.h, { wall: tin(50, key.color), lid: tin(51, key.color) }, { ppu: 60 }))
    root.add(holder)
    return { type: key.type, holder }
  })

  const pilotOn = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb060').multiplyScalar(2.2) })
  const pilotOff = new THREE.MeshBasicMaterial({ color: '#3a3026' })
  const pilot = new THREE.Mesh(new THREE.SphereGeometry(PILOT.r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), pilotOff)
  pilot.position.set(PILOT.x, BASE.h + 0.04, PILOT.z)
  root.add(pilot)

  const stem = greyCylinder(kit, 0.24, HEAD.y - BASE.h - 0.05, '#e3dcc8', 16)
  stem.position.set(0, BASE.h, HEAD.z - 0.75)
  root.add(stem)

  const head = new THREE.Group()
  head.position.set(0, HEAD.y, HEAD.z)
  head.rotation.x = HEAD.tilt
  // the motor housing behind the blades, a drum lying on its side
  const housing = paperBox(kit, drumFootprint(0.75, 14), 1.1, { wall: enamel(false), lid: enamel(false) }, { ppu: 50 })
  housing.rotation.x = Math.PI / 2
  housing.position.z = -1.7
  head.add(housing)

  const blades = new THREE.Group()
  const blade = bladeOutline()
  const bladePrint: Paint = (P) => {
    P.fill('#e9e2cf')
    P.draw((g) => {
      g.strokeStyle = '#b9ad8e'
      g.lineWidth = 0.03
      g.beginPath()
      g.moveTo(0, 0.35)
      g.lineTo(0, 1.7)
      g.stroke()
    })
    P.innerShade('#6a5a3a', { alpha: 0.2, blurPx: 8 })
  }
  for (let i = 0; i < 3; i += 1) {
    const arm = new THREE.Group()
    arm.rotation.z = (i / 3) * Math.PI * 2
    const card = standingCard(kit, blade, bladePrint, { ppu: 50, back: true })
    // each blade pitched about its own length, so the turning reads as a fan and not a flat disc
    card.rotation.y = 0.32
    arm.add(card)
    blades.add(arm)
  }
  const cap = paperBox(kit, drumFootprint(0.32, 12), 0.22, { wall: enamel(false), lid: tin(52, '#d6d0bc') }, { ppu: 70 })
  cap.rotation.x = Math.PI / 2
  cap.position.z = 0.02
  blades.add(cap)
  blades.position.z = -0.3
  head.add(blades)

  // the wire guard: one card cut with every window, centred on the hub; the back guard shares its print
  const guard = new THREE.Group()
  const frontGuard = standingCard(kit, circle(HEAD.guard, 48), tin(53, '#cdcac0'), { ppu: 46, thickness: 0.05, edge: 0.02, back: true, holes: guardHoles() })
  guard.add(frontGuard)
  const back = frontGuard.clone()
  back.position.z = -0.75
  back.scale.setScalar(0.94)
  guard.add(back)
  head.add(guard)
  root.add(head)

  let speed = 0
  let goal = 0
  let reduced = false
  const hull: HotspotHull = { object: root, points: boxCorners(-2.2, 0, -1.4, 2.2, 6.8, 1.4, THREE.Vector3) }

  return {
    root,
    place(layout: DeskLayout) {
      root.position.set(layout.fan.x, 0, layout.fan.z)
      root.rotation.y = layout.fan.yaw ?? 0
    },
    apply(state: WorldState) {
      const { noiseType, level, running } = state.fan
      reduced = state.reducedMotion
      goal = running && !reduced ? (Math.PI * 2) / fanSpinSeconds(level) : 0
      for (const key of keys) key.holder.position.y = BASE.h - (key.type === noiseType ? KEY.sink : 0)
      pilot.material = noiseType !== 'off' ? pilotOn : pilotOff
    },
    tick(dt: number) {
      // the blades spin up and run down like a motor's, except under reduced motion, where they simply stop
      speed = reduced ? goal : speed + (goal - speed) * Math.min(1, dt * 1.2)
      blades.rotation.z -= speed * dt
    },
    *hulls(): Iterable<readonly [HotspotId, HotspotHull]> {
      yield ['fan', hull]
    },
    dispose() {
      // whichever pilot material is not on the lamp is outside the scene's tree
      pilotOn.dispose()
      pilotOff.dispose()
    },
  }
}
