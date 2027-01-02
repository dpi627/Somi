import * as THREE from 'three'
import { BREATH, BREATH_CYCLE_SEC } from '../audio/breath'
import { clamp01 } from '../utils/colorAndMath'
import { mix, smooth, spring, stretch } from './easing'
import {
  clay,
  cream,
  eyeLine,
  face,
  feathers,
  fur,
  gold,
  laptop,
  markings,
  pair,
  peach,
  sides,
  tailRoot,
  type Kind,
} from './friendDetails'

/** Where a friend is between asleep and at work, part by part. */
export interface Pose {
  /** 0 shut, 1 wide open. */
  eyes: number
  /** 0 curled up for the night, 1 on its feet: the magpie opens its wings, the dolphin rises on its tail. */
  stand: number
  /** 0 packed away, 1 open in front of its owner. */
  laptop: number
  /** 1 once the timer has run out: the head sinks onto the chest. */
  rest: number
}

/** One slow round of looking up, swaying and typing. Asleep, everything follows the longer breathing cycle instead. */
export const WORK_CYCLE_SEC = 5

const TAU = Math.PI * 2

/**
 * One clock for the whole change of albums: the eyes open, the friend gets up, then the laptop pops open. Run
 * backwards it packs up, sits down and slowly shuts its eyes.
 */
export function poseAt(wake: number, rest = 0): Pose {
  return {
    eyes: smooth(stretch(wake, 0, 0.3)),
    stand: spring(stretch(wake, 0.2, 0.8)),
    laptop: spring(stretch(wake, 0.6, 1)),
    rest: smooth(rest),
  }
}

const HIP = 0.17
/** How far the folded wing turns to open. */
const WING_TURN = 1.75

export function makeFriend(kind: Kind) {
  const root = new THREE.Group()
  const companion = kind === 'bunny' || kind === 'cat' || kind === 'pup'
  const bird = kind === 'bamboo-rain'
  const dolphin = kind === 'moon-tide'
  const bear = kind === 'cloud-forest'
  const frog = kind === 'firefly-creek'
  const coat = fur[kind]
  const tunic = kind === 'cat' ? 0x39978a : kind === 'bunny' ? 0xf27068 : 0x339cd5
  const torso = clay()
  const head = clay()
  const eyes = clay(0, eyeLine(kind), 0)
  const lids = clay()
  const tail = clay(...(tailRoot[kind] ?? [0, 0, 0]))
  const ears = pair((s) => clay(s * 0.26, 0.3, 0))
  const arms = pair((s) => clay(s * 0.284, 0.575, 0.16))
  const legs = pair((s) => clay(s * 0.2, HIP, -0.03))
  const feet = pair((s) => clay(s * 0.21, 0, 0))

  torso.oval(companion ? tunic : bird ? 0x446ada : coat, 0, 0.423, 0, 0.426, 0.403, 0.372)
  if (companion) {
    torso.oval(cream, 0, 0.489, 0.185, 0.39, 0.124, 0.252)
    torso.oval(gold, 0, 0.368, 0.383, 0.054, 0.056, 0.034)
  } else if (!bear) {
    torso.oval(cream, 0, 0.372, 0.19, 0.315, 0.306, 0.227)
  }
  for (const s of sides) {
    arms[s].oval(bird ? 0x3463c2 : coat, s * 0.368, 0.394, 0.195, 0.121, 0.229, 0.155, s * 0.434)
    if (dolphin) continue
    const limb = bird ? 0xff6433 : coat
    legs[s].oval(limb, s * 0.221, 0.143, 0.246, 0.173, 0.144, 0.235)
    if (companion || bear) legs[s].oval(bear ? 0xbb7e68 : peach, s * 0.227, 0.151, 0.463, 0.089, 0.071, 0.027)
    feet[s].oval(limb, s * 0.215, 0.078, 0.08, 0.158, 0.08, 0.21)
  }
  face(kind, head.oval, eyes.oval, lids.oval)
  markings(kind, { head, torso, tail, ears, arms, legs, feet })

  const geometry = new THREE.SphereGeometry(1, 16, 12)
  const detail = new THREE.SphereGeometry(1, 10, 8)
  const material = new THREE.MeshStandardMaterial({ roughness: 0.68 })
  const toy = new THREE.Group()
  root.add(toy)
  for (const part of [torso, head, tail]) part.cast(geometry, material)
  for (const part of [eyes, lids]) part.cast(detail, material)
  toy.add(torso.joint)
  torso.joint.add(head.joint, tail.joint)
  head.joint.add(eyes.joint, lids.joint)
  const wings = bird ? pair((s) => feathers(s, WING_TURN)) : null
  for (const s of sides) {
    for (const limb of [ears[s], arms[s], legs[s], feet[s]]) limb.cast(geometry, material)
    head.joint.add(ears[s].joint)
    torso.joint.add(arms[s].joint)
    toy.add(legs[s].joint, feet[s].joint)
    if (wings) {
      wings[s].cast(geometry, material)
      arms[s].joint.add(wings[s].joint)
    }
  }
  const computer = companion ? null : laptop(material, detail)
  if (computer) toy.add(computer)
  const gaze = kind === 'starry-paddies' ? -0.362 : 0

  /** Draws the friend at a moment in time. The same inputs always give the same pose, so time 0 holds it still. */
  function tick(seconds: number, pose: Pose, playing: boolean) {
    const awake = pose.eyes
    const stand = companion ? 0 : pose.stand
    const open = companion ? 0 : Math.max(0, pose.laptop)
    const phase = seconds % BREATH_CYCLE_SEC
    const asleepBreath = smooth(
      phase < BREATH.inhaleSec ? phase / BREATH.inhaleSec : (BREATH_CYCLE_SEC - phase) / BREATH.exhaleSec,
    )
    const night = Math.sin((seconds * TAU) / BREATH_CYCLE_SEC)
    const day = Math.sin((seconds * TAU) / WORK_CYCLE_SEC)
    const beat = Math.sin((seconds * 2 * TAU) / WORK_CYCLE_SEC)
    const nod = playing && !companion ? beat * awake : 0

    toy.scale.y = 1 + mix(0.029 * asleepBreath, 0.01 * (1 - Math.cos((seconds * TAU) / WORK_CYCLE_SEC)), awake)
    const lift = (dolphin ? 0.4 : 0.34) * stand
    torso.joint.position.y = lift
    torso.joint.rotation.z = 0.035 * day * awake

    head.joint.position.y = 0.926 - 0.092 * pose.rest + 0.018 * nod
    head.joint.rotation.x = -0.226 + mix(0.111 + 0.045 * asleepBreath, 0.056 * nod, awake)
    head.joint.rotation.y = gaze + 0.22 * day ** 3 * awake
    head.joint.rotation.z = mix(-0.114 + 0.04 * night, 0.033 + 0.04 * beat, awake)

    // The two friends on a page never blink in step.
    const blink = companion ? (seconds + 1.3) % 4.3 : seconds % 3.7
    const lidsUp = awake * Math.min(1, Math.abs(blink - 2.19) / 0.11)
    eyes.joint.visible = lidsUp > 0.12
    eyes.joint.scale.y = Math.max(0.12, lidsUp)
    lids.joint.visible = !eyes.joint.visible

    tail.joint.rotation.z = mix(0.05 * night, 0.12 * beat, awake) - (dolphin ? 1.34 : bird ? 0.3 : 0.5) * stand
    for (const s of sides) {
      ears[s].joint.rotation.z = s * mix(0.03 * night, 0.07 * day, awake)
      if (bird) {
        arms[s].joint.rotation.z = s * stand * (WING_TURN + 0.14 * day)
      } else {
        // The hands take turns on the keyboard.
        const tap = 0.1 * Math.sin((seconds * 6 * TAU) / WORK_CYCLE_SEC + s) * open * clamp01(1 - 2 * day ** 3)
        arms[s].joint.rotation.x = mix(0, -0.85, stand) + tap - (companion ? 0.09 * (1 + s * day) * awake : 0)
        arms[s].joint.rotation.z = -s * 0.5 * stand
      }
      // A leg swings from straight out in front to straight down, and its foot takes the weight.
      const turn = (stand * Math.PI) / 2
      legs[s].joint.position.set(s * 0.2, HIP + lift, mix(-0.03, 0.05, stand))
      legs[s].joint.rotation.x = companion ? -0.05 * (1 + s * beat) * awake : turn
      // The frog's folded thighs slim down into legs.
      if (frog) legs[s].joint.scale.x = mix(1, 0.62, stand)
      feet[s].joint.visible = stand > 0.02
      feet[s].joint.scale.setScalar(Math.max(0.001, stand))
      feet[s].joint.position.z = 0.02 + 0.4 * Math.cos(turn)
      if (wings) {
        wings[s].joint.visible = stand > 0.02
        wings[s].joint.scale.setScalar(Math.max(0.001, stand))
      }
    }
    if (computer) {
      computer.visible = open > 0.02
      computer.scale.setScalar(Math.max(0.001, open))
      computer.position.set(0, bird ? 0 : lift, bird ? 0.2 * stand : 0)
    }
  }
  tick(0, poseAt(0), false)
  return { root, head: head.joint, tick }
}
