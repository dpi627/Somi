import * as THREE from 'three'
import { drawnPiece, draw2 as D2, type Paint } from '../../../vendor/papercraft/paperkit-2d.js'
import type { HotspotId, WorldState } from '../../contract'
import type { DeskLayout } from '../deskLayout'
import { lidPiece } from '../book/animals/sleeper'
import { cardOf, tCardOf, type Piece } from '../book/scenes/kit'
import { CORE, INK, LIGHT, NIGHT } from '../palette'
import { boxCorners, type HotspotHull, type Kit, type Part } from '../types'
import { cypress } from './deskArt'
import { drumFootprint, materialsOf, paperBox } from './deskKit'

const BASE = { r: 1.5, h: 0.45 }
const SHADE = { r: 1.15, h: 1.5 }
/** Where the owl stands: on the lantern's lid. */
const PERCH = BASE.h + 0.04 + SHADE.h + 0.04
const OWL = { body: '#9a8468', dark: '#5e4a36', wing: '#7d6a52', face: '#dccaa2', collar: '#e8d6aa', beak: '#c9a46a' }
const EYES = [
  { x: -0.27, y: 1.74, r: 0.2 },
  { x: 0.27, y: 1.74, r: 0.2 },
]
/** How bright the lantern's paper glows when the lamp is on. */
const SHADE_GLOW = 0.55

/** Washi on a bamboo frame: cream paper, the ribs showing through, a band at the top and the foot. */
const washi: Paint = (P) => {
  P.fill('#efe2c4')
  P.draw((g) => {
    const { x0, x1, y0, y1 } = P.box
    g.fillStyle = '#b89a6a'
    g.globalAlpha = 0.45
    for (let x = x0 + 0.12; x < x1; x += 0.36) g.fillRect(x, y0, 0.035, y1 - y0)
    g.globalAlpha = 0.7
    g.fillRect(x0, y0, x1 - x0, 0.08)
    g.fillRect(x0, y1 - 0.08, x1 - x0, 0.08)
    g.globalAlpha = 1
  })
}

/**
 * 領角鴞, the collared scops owl: ear tufts, a pale facial disc, the buff collar it is named for, streaked breast,
 * spotted wings and round amber eyes, gripping the lantern's rim. Feet on y = 0.
 */
function owlPiece(): Piece {
  const [pts, paint] = drawnPiece(
    (g, ink) => {
      g.fillStyle = ink(OWL.body)
      D2.poly(g, [[-0.66, 1.9], [-0.46, 2.34], [-0.2, 2.02]])
      D2.poly(g, [[0.66, 1.9], [0.46, 2.34], [0.2, 2.02]])
      D2.ell(g, 0, 1.0, 0.8, 0.98)
      D2.ell(g, 0, 1.76, 0.72, 0.52)
      g.fillStyle = ink(OWL.wing)
      D2.ell(g, -0.68, 0.92, 0.3, 0.7, 0.15)
      D2.ell(g, 0.68, 0.92, 0.3, 0.7, -0.15)
      g.fillStyle = ink(OWL.collar)
      D2.ell(g, 0, 1.36, 0.54, 0.15)
      g.fillStyle = ink(OWL.face)
      D2.ell(g, -0.27, 1.72, 0.31, 0.33)
      D2.ell(g, 0.27, 1.72, 0.31, 0.33)
      g.fillStyle = ink(OWL.beak)
      D2.ell(g, -0.26, 0.09, 0.17, 0.07)
      D2.ell(g, 0.26, 0.09, 0.17, 0.07)
      // printed details: breast streaks, wing spots, the dark rims of the eyes, the beak
      g.fillStyle = ink(OWL.dark, 'print')
      for (const [x, y] of [[-0.3, 1.05], [0, 0.95], [0.3, 1.05], [-0.18, 0.7], [0.18, 0.7], [-0.36, 0.45], [0, 0.4], [0.36, 0.45]] as const) D2.ell(g, x, y, 0.025, 0.08)
      g.fillStyle = ink('#efe2c4', 'print')
      for (const s of [-1, 1]) for (const [dx, y] of [[0.0, 1.2], [0.05, 0.92], [0.0, 0.64]] as const) D2.ell(g, s * (0.68 + dx), y, 0.045, 0.035)
      g.fillStyle = ink(OWL.dark, 'print')
      for (const eye of EYES) D2.ell(g, eye.x, eye.y, eye.r, eye.r)
      g.fillStyle = ink(OWL.beak, 'print')
      D2.poly(g, [[-0.07, 1.6], [0.07, 1.6], [0, 1.44]])
    },
    { w: 2.3, h: 2.5, res: 200 },
  )
  // the eyes are printed over everything, and glow a little: amber you can see across the dark room
  const eyes = (g: CanvasRenderingContext2D, iris: string) => {
    for (const eye of EYES) {
      g.fillStyle = iris
      g.beginPath()
      g.arc(eye.x, eye.y, eye.r * 0.8, 0, Math.PI * 2)
      g.fill()
    }
  }
  return [
    pts,
    (P) => {
      paint(P)
      P.draw((g) => {
        eyes(g, LIGHT)
        for (const eye of EYES) {
          g.fillStyle = INK
          g.beginPath()
          g.arc(eye.x, eye.y - 0.01, eye.r * 0.4, 0, Math.PI * 2)
          g.fill()
          g.fillStyle = CORE
          g.beginPath()
          g.arc(eye.x - 0.04, eye.y + 0.05, eye.r * 0.15, 0, Math.PI * 2)
          g.fill()
        }
      })
      P.glow((g) => eyes(g, LIGHT))
    },
  ]
}

/**
 * A collared scops owl on a paper night-light, the way to the about sheet: a cypress base, a washi lantern that
 * glows warm with the desk's lamp inside it, and the owl keeping watch on top, blinking now and then. In Zen Mode the
 * lamp goes out and the owl dozes, its lids drooping and its head nodding.
 */
export function createOwlLamp(kit: Kit, light: THREE.PointLight): Part {
  const root = new THREE.Group()
  root.name = 'owl-lamp'
  root.add(paperBox(kit, drumFootprint(BASE.r, 16), BASE.h, { wall: cypress(61, { base: '#7a4e32' }), lid: cypress(62, { base: '#8a5a3a' }) }, { ppu: 40 }))
  const shade = paperBox(kit, drumFootprint(SHADE.r, 14), SHADE.h, { wall: washi, lid: cypress(63, { base: '#8a5a3a' }) }, { ppu: 44 })
  shade.position.y = BASE.h + 0.04
  root.add(shade)
  // the paper walls glow by their own print (ribs darker), so the lit lantern still reads as washi and not a flat
  // light; the wooden lid the owl stands on does not
  const lidMaterials = new Set(shade.userData.top?.parent ? materialsOf(shade.userData.top.parent) : [])
  const glowing = materialsOf(shade).filter((material) => material.map && !lidMaterials.has(material))
  for (const material of glowing) {
    material.emissive.set(NIGHT.lamp)
    material.emissiveMap = material.map
    material.needsUpdate = true
  }
  // the lamp inside the lantern lights the desk round it
  light.position.set(0, BASE.h + SHADE.h * 0.6, 0.2)
  root.add(light)

  const owl = new THREE.Group()
  owl.position.y = PERCH
  owl.scale.setScalar(1.15)
  const nod = new THREE.Group()
  owl.add(nod)
  const body = tCardOf(kit, owlPiece(), { depth: 0.55, res: 1.6 })
  nod.add(body)
  const eyeGlow: Array<(v: number) => void> = []
  body.traverse((node) => {
    const set = (node as THREE.Mesh).userData?.setGlow as ((v: number) => void) | undefined
    if (set) eyeGlow.push(set)
  })
  const lids = EYES.map((eye) => {
    const pivot = new THREE.Group()
    pivot.position.set(eye.x, eye.y + eye.r * 1.04, 0.1)
    const lid = cardOf(kit, lidPiece(eye.r, OWL.face, OWL.dark), { res: 2.4 })
    lid.position.y = -eye.r * 2.08
    lid.scale.z = 0.5
    pivot.add(lid)
    nod.add(pivot)
    return pivot
  })
  root.add(owl)

  const hull: HotspotHull = { object: root, points: boxCorners(-1.6, 0, -1.5, 1.6, 4.3, 1.5, THREE.Vector3) }
  let on = true
  let reduced = false
  let glow = 1
  let open = 1
  let nextBlink = 4
  let blinkAge = -1

  return {
    root,
    place(layout: DeskLayout) {
      root.position.set(layout.owl.x, 0, layout.owl.z)
      root.rotation.y = layout.owl.yaw ?? 0
    },
    apply(state: WorldState) {
      on = state.lamp.on
      reduced = state.reducedMotion
    },
    tick(dt: number, t: number) {
      // the lantern warms up and cools down with the lamp (0.8 s, as the light itself)
      const glowGoal = on ? 1 : 0
      glow = reduced ? glowGoal : THREE.MathUtils.clamp(glow + Math.sign(glowGoal - glow) * (dt / 0.8), 0, 1)
      for (const material of glowing) material.emissiveIntensity = SHADE_GLOW * glow
      for (const set of eyeGlow) set(0.6 * glow)

      // awake it blinks every few seconds; dozing, its lids hang almost shut and its head nods slowly
      let openGoal = on ? 1 : 0.12
      if (on && !reduced) {
        nextBlink -= dt
        if (nextBlink <= 0 && blinkAge < 0) blinkAge = 0
        if (blinkAge >= 0) {
          blinkAge += dt
          openGoal = blinkAge < 0.08 ? 0 : 1
          if (blinkAge > 0.22) {
            blinkAge = -1
            nextBlink = 3.5 + ((t * 7.31) % 1) * 3.5
          }
        }
      }
      open = reduced ? openGoal : open + (openGoal - open) * Math.min(1, dt * (openGoal < open ? (on ? 30 : 1.2) : 14))
      for (const lid of lids) lid.scale.y = Math.max(0.02, 1 - open)
      nod.rotation.x = !on && !reduced ? 0.07 * (0.5 + 0.5 * Math.sin((t / 5) * Math.PI * 2)) : 0
    },
    *hulls(): Iterable<readonly [HotspotId, HotspotHull]> {
      yield ['owl', hull]
    },
  }
}
