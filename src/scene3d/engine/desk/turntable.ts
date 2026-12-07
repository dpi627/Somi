import * as THREE from 'three'
import { knobAngle } from '../../../hooks/useRotaryKnob'
import { ARM_PLAY_DEG } from '../../../bedside/Turntable'
import { shape, type Paint } from '../../../vendor/papercraft/paperkit-2d.js'
import type { HotspotId, WorldState } from '../../contract'
import type { DeskLayout } from '../deskLayout'
import { greyCylinder } from '../greybox'
import { ACCENT, CORE, INK, LIGHT } from '../palette'
import { boxCorners, ringPoints, type HotspotHull, type Kit, type Part } from '../types'
import { cypress, felt, tin } from './deskArt'
import { boxFootprint, circle, drumFootprint, lyingCard, paperBox, rect } from './deskKit'
import { RECORD, createRecordModel } from './record'

/** The whole turntable is printed this much bigger than its drawing: the desk's main instrument, easy to reach. */
const SCALE = 1.15
/** The plinth runs further right than the platter needs (centred at `x`), so the knob has a field of its own. */
const PLINTH = { x: 1.0, w: 12.6, h: 1.4, d: 8.6 }
const PLATTER = { x: -1.2, z: 0, r: 3.5, h: 0.32 }
const FELT = 0.08
/** The tonearm: its post, its length from the pivot to the stylus, and how high it rides over the plinth. */
const ARM = { x: 3.6, z: -2.8, length: 6.1, y: 0.86 }
/** In the front right, on its own tin plate with room all round: clear of the arm's rest, the mute key and the edge. */
const KNOB = { x: 5.6, z: 2.6, r: 0.78, h: 0.62, sides: 14, plate: 1.5 }
const MUTE = { x: 3.2, z: 3.35, w: 1.3, d: 0.9, h: 0.3 }

/** The turntable's box on the desk, in its own turned frame (x0, x1, z0, z1, height), for the camera fit. */
export const TURNTABLE_EXTENT = [
  (PLINTH.x - PLINTH.w / 2) * SCALE,
  (PLINTH.x + PLINTH.w / 2) * SCALE,
  (-PLINTH.d / 2) * SCALE,
  (PLINTH.d / 2) * SCALE,
  2.4 * SCALE,
] as const
/** About 8 turns a minute (DESIGN.md: slow enough to watch while falling asleep); 30 s a turn under reduced motion. */
const SPIN = (8 / 60) * Math.PI * 2
const SPIN_REDUCED = (2 / 60) * Math.PI * 2
/** Lifted, the arm's far end rises this many radians; it settles onto the record while the music plays. */
const ARM_LIFT = 0.05

/** A point on the plinth's lid print for a point (x, z) on the plinth (the lid's y runs from the front edge back). */
const onLid = (x: number, z: number) => [x - PLINTH.x, PLINTH.d / 2 - z] as const

/** The plinth's lid: cypress with an inlay, the knob's tin plate and its volume scale, a tin plate under the arm. */
function plinthLid(): Paint {
  const wood = cypress(11, { base: '#9a6a44', inlay: true })
  return (P) => {
    wood(P)
    P.draw((g) => {
      // the knob's plate: brushed tin with a fine ink ring, so the knob sits in a field of its own
      const [kx, ky] = onLid(KNOB.x, KNOB.z)
      g.fillStyle = '#c9c3b0'
      g.beginPath()
      g.arc(kx, ky, KNOB.plate, 0, Math.PI * 2)
      g.fill()
      g.strokeStyle = '#6e6c64'
      g.lineWidth = 0.035
      g.stroke()
      g.strokeStyle = '#8f8a78'
      g.lineWidth = 0.02
      g.beginPath()
      g.arc(kx, ky, KNOB.plate - 0.14, 0, Math.PI * 2)
      g.stroke()
      // the volume scale: dots from silent to full, growing as they go
      for (let i = 0; i <= 10; i += 1) {
        const a = THREE.MathUtils.degToRad(knobAngle(i / 10))
        const d = KNOB.r + 0.36
        g.fillStyle = i === 10 ? ACCENT : INK
        g.globalAlpha = i === 10 ? 0.95 : 0.7
        g.beginPath()
        g.arc(kx + Math.sin(a) * d, ky + Math.cos(a) * d, 0.045 + i * 0.006, 0, Math.PI * 2)
        g.fill()
      }
      g.globalAlpha = 1
      // a tin plate under the tonearm's post
      const [ax, ay] = onLid(ARM.x, ARM.z)
      g.fillStyle = '#b9b8b0'
      g.beginPath()
      g.arc(ax, ay, 0.85, 0, Math.PI * 2)
      g.fill()
      g.strokeStyle = '#6e6c64'
      g.lineWidth = 0.03
      g.stroke()
    })
  }
}

/** The knob's face: cream, a fine ring, and an ink pointer from the middle toward the back of the knob. */
function knobFace(apothem: number): Paint {
  return (P) => {
    P.fill('#ecdcb6')
    P.draw((g) => {
      g.strokeStyle = '#b8a27a'
      g.lineWidth = 0.025
      g.beginPath()
      g.arc(0, apothem, KNOB.r * 0.72, 0, Math.PI * 2)
      g.stroke()
      g.fillStyle = INK
      g.fillRect(-0.05, apothem + 0.12, 0.1, KNOB.r * 0.62)
    })
    P.innerShade('#6a4a2a', { alpha: 0.3, blurPx: 6 })
  }
}

/** The knob's edge: knurled, fine vertical ridges. */
const knurl: Paint = (P) => {
  P.fill('#d8c49a')
  P.draw((g) => {
    const { x0, y0, x1, y1 } = P.box
    g.fillStyle = '#8a7350'
    g.globalAlpha = 0.5
    for (let x = x0 + 0.05; x < x1; x += 0.12) g.fillRect(x, y0, 0.035, y1 - y0)
    g.globalAlpha = 1
  })
}

/** The platter's rim: tin with a row of strobe dots, so the turning shows from the side. */
function platterRim(seed: number): Paint {
  const metal = tin(seed)
  return (P) => {
    metal(P)
    P.draw((g) => {
      const { x0, y0, x1, y1 } = P.box
      g.fillStyle = '#4a4840'
      g.globalAlpha = 0.7
      for (let x = x0 + 0.1; x < x1; x += 0.3) g.fillRect(x, (y0 + y1) / 2 - 0.05, 0.12, 0.1)
      g.globalAlpha = 1
    })
  }
}

/** The mute key's sticker: a speaker, and when muted a vermilion stroke through it. */
function speakerGlyph(muted: boolean): Paint {
  return (P) => {
    P.fill(CORE)
    P.draw((g) => {
      g.fillStyle = INK
      g.beginPath()
      g.moveTo(-0.3, -0.07)
      g.lineTo(-0.18, -0.07)
      g.lineTo(-0.04, -0.19)
      g.lineTo(-0.04, 0.19)
      g.lineTo(-0.18, 0.07)
      g.lineTo(-0.3, 0.07)
      g.closePath()
      g.fill()
      g.strokeStyle = muted ? ACCENT : INK
      g.lineWidth = 0.045
      g.lineCap = 'round'
      if (muted) {
        g.beginPath()
        g.moveTo(0.06, -0.14)
        g.lineTo(0.3, 0.14)
        g.moveTo(0.06, 0.14)
        g.lineTo(0.3, -0.14)
        g.stroke()
      } else {
        for (const r of [0.12, 0.22]) {
          g.beginPath()
          g.arc(0.0, 0, r, -0.8, 0.8)
          g.stroke()
        }
      }
    })
  }
}

/**
 * The cypress-wood turntable: a printed paper plinth, a tin platter with its felt mat, the record with the playing
 * record's Hakka floral label, the tonearm on its post, the volume knob and the mute key. The record turns while the
 * music plays, the arm swings to `armDeg` and settles onto the groove, the mat glows warm while a record hovers over it.
 */
export function createTurntable(kit: Kit): Part {
  const root = new THREE.Group()
  root.name = 'turntable'
  const plinthWall = cypress(12, { base: '#8a5a3a' })
  root.scale.setScalar(SCALE)
  const plinth = paperBox(kit, boxFootprint(PLINTH.w, PLINTH.d), PLINTH.h, { wall: plinthWall, lid: plinthLid() }, { ppu: 40 })
  plinth.position.x = PLINTH.x
  root.add(plinth)

  // ---- the platter: a tin drum, the felt mat on it, the record on the mat; all of it turns ----
  const platter = new THREE.Group()
  platter.position.set(PLATTER.x, PLINTH.h, PLATTER.z)
  const drum = paperBox(kit, drumFootprint(PLATTER.r, 20), PLATTER.h, { wall: platterRim(3) }, { ppu: 40 })
  platter.add(drum)
  const mat = lyingCard(kit, circle(PLATTER.r - 0.04, 64), felt('#4a5450'), { ppu: 36, edge: 0.03 })
  mat.position.y = PLATTER.h
  platter.add(mat)
  const record = createRecordModel(kit)
  record.root.position.y = PLATTER.h + FELT
  platter.add(record.root)
  const spindle = greyCylinder(kit, 0.09, 0.22, '#c9c6bc', 12)
  spindle.position.y = PLATTER.h + FELT + RECORD.thickness
  platter.add(spindle)
  root.add(platter)
  const matMaterial = mat.card.material[0]
  matMaterial.emissive.set(LIGHT)

  // ---- the tonearm: a post, an arm that swings about it and tips down onto the record ----
  const post = new THREE.Group()
  post.position.set(ARM.x, PLINTH.h, ARM.z)
  post.add(greyCylinder(kit, 0.42, ARM.y, '#c9c6bc', 16))
  const swing = new THREE.Group()
  swing.position.y = ARM.y
  post.add(swing)
  const lift = new THREE.Group()
  swing.add(lift)
  // the arm is drawn along its card's y (away from the reader); turned round, it reaches from the post toward the reader
  const arm = lyingCard(kit, rect(0.2, ARM.length - 0.5).map(([x, y]) => [x, y + (ARM.length - 0.5) / 2 - 0.6]), tin(21, '#cfccc2'), { ppu: 60, edge: 0.02 })
  arm.rotation.y = Math.PI
  lift.add(arm)
  const head = new THREE.Group()
  head.position.set(0, 0, ARM.length - 0.55)
  head.rotation.y = -0.35
  const shell = lyingCard(kit, shape.roundedRect(0.6, 0.95, 0.12).map(([x, y]) => [x, y - 0.475]), (P) => {
    P.fill('#2f2a30')
    P.draw((g) => {
      g.fillStyle = ACCENT
      g.fillRect(-0.3, -0.06, 0.6, 0.12)
    })
  }, { ppu: 80, edge: 0.02 })
  head.add(shell)
  const cartridge = greyCylinder(kit, 0.16, 0.32, '#3a3438', 10)
  cartridge.position.y = -0.32
  head.add(cartridge)
  lift.add(head)
  const weight = greyCylinder(kit, 0.36, 0.42, '#8a8880', 14)
  weight.position.set(0, 0.08, -0.4)
  lift.add(weight)
  root.add(post)
  // the rest the arm lies on when lifted off the record
  const rest = greyCylinder(kit, 0.11, ARM.y - 0.06, '#c9c6bc', 10)
  rest.position.set(ARM.x, PLINTH.h, ARM.z + ARM.length - 1.9)
  root.add(rest)

  // ---- the volume knob and the mute key ----
  const knob = new THREE.Group()
  knob.position.set(KNOB.x, PLINTH.h, KNOB.z)
  const apothem = KNOB.r * Math.cos(Math.PI / KNOB.sides)
  knob.add(paperBox(kit, drumFootprint(KNOB.r, KNOB.sides), KNOB.h, { wall: knurl, lid: knobFace(apothem) }, { ppu: 70 }))
  root.add(knob)

  const mute = new THREE.Group()
  mute.position.set(MUTE.x, PLINTH.h, MUTE.z)
  mute.add(paperBox(kit, boxFootprint(MUTE.w, MUTE.d), MUTE.h, { wall: tin(31, '#d6cfbc'), lid: tin(32, '#d6cfbc') }, { ppu: 70 }))
  const glyphs = [false, true].map((muted) => {
    const glyph = lyingCard(kit, shape.roundedRect(0.9, 0.56, 0.08).map(([x, y]) => [x, y - 0.28]), speakerGlyph(muted), { ppu: 140, thickness: 0.02, edge: 0.015 })
    // on the key's lid (whose card is centred on the top of the walls)
    glyph.position.y = MUTE.h + 0.045
    mute.add(glyph)
    return glyph
  })
  root.add(mute)

  let armDeg = 0
  let armTarget = 0
  let armDown = 0
  let spinning = false
  let spinSpeed = 0
  let reduced = false
  let glow = 0
  let glowGoal = 0

  const platterHull: HotspotHull = { object: root, points: ringPoints(PLATTER.x, PLINTH.h + 0.4, PLATTER.z, PLATTER.r, THREE.Vector3) }
  const knobHull: HotspotHull = { object: knob, points: [...ringPoints(0, 0, 0, KNOB.r, THREE.Vector3, 8), ...ringPoints(0, KNOB.h, 0, KNOB.r, THREE.Vector3, 8)] }
  const muteHull: HotspotHull = { object: mute, points: boxCorners(-MUTE.w / 2, 0, -MUTE.d / 2, MUTE.w / 2, MUTE.h, MUTE.d / 2, THREE.Vector3) }

  return {
    root,
    place(layout: DeskLayout) {
      root.position.set(layout.turntable.x, 0, layout.turntable.z)
      root.rotation.y = layout.turntable.yaw ?? 0
    },
    apply(state: WorldState) {
      const t = state.turntable
      armTarget = t.armDeg
      spinning = t.spinning
      reduced = state.reducedMotion
      if (reduced) armDeg = armTarget
      record.show(t.trackId)
      knob.rotation.y = -THREE.MathUtils.degToRad(knobAngle(t.muted ? 0 : t.volume))
      mute.position.y = PLINTH.h - (t.muted ? 0.14 : 0)
      glyphs[0].visible = !t.muted
      glyphs[1].visible = t.muted
      glowGoal = t.dropReady ? 1 : 0
    },
    tick(dt: number) {
      armDeg += (armTarget - armDeg) * Math.min(1, dt * 3)
      swing.rotation.y = -THREE.MathUtils.degToRad(armDeg)
      // the stylus only comes down once the arm is over the groove and the record turns
      const downGoal = spinning && armDeg > ARM_PLAY_DEG - 1.5 ? 1 : 0
      armDown = reduced ? downGoal : armDown + (downGoal - armDown) * Math.min(1, dt * 4)
      // lying on its rest the arm is level; swinging out it is lifted clear of the record
      lift.rotation.x = -ARM_LIFT * (1 - armDown) * Math.min(1, armDeg / 6)
      // the platter winds up and runs down like a real motor
      const goal = spinning ? (reduced ? SPIN_REDUCED : SPIN) : 0
      spinSpeed += (goal - spinSpeed) * Math.min(1, dt * 1.6)
      platter.rotation.y -= spinSpeed * dt
      glow = reduced ? glowGoal : glow + (glowGoal - glow) * Math.min(1, dt * 8)
      matMaterial.emissiveIntensity = 0.45 * glow
    },
    *hulls(): Iterable<readonly [HotspotId, HotspotHull]> {
      yield ['platter', platterHull]
      yield ['knob', knobHull]
      yield ['mute', muteHull]
    },
  }
}
