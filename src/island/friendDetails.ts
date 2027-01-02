import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { TrackId } from '../types/somi'
import type { IslandPrefs } from './preferences'

export type Kind = TrackId | IslandPrefs['friend']
export const sides = [-1, 1] as const
export type Side = (typeof sides)[number]
const dark = 0x362337
export const cream = 0xfff1cc
export const peach = 0xff8274
export const gold = 0xffbd36
export const fur: Record<Kind, number> = {
  'cloud-forest': 0x3f4154,
  'firefly-creek': 0x9edb59,
  'moon-tide': 0xffd9ce,
  'bamboo-rain': 0x353859,
  'starry-paddies': 0xffcd8b,
  bunny: 0xfff3dc,
  cat: 0xffb14c,
  pup: 0xd88851,
}

/**
 * A batch of ellipsoids moving together about one joint, with one draw call regardless of the number of details.
 * Every detail is placed where it lies on the sleeping friend, so a joint at rest changes nothing.
 */
export function clay(x = 0, y = 0, z = 0) {
  const joint = new THREE.Group()
  joint.position.set(x, y, z)
  const pieces: Array<{ matrix: THREE.Matrix4; color: THREE.Color }> = []
  const pose = new THREE.Object3D()
  function oval(
    color: number,
    px: number,
    py: number,
    pz: number,
    width: number,
    height: number,
    depth: number,
    roll = 0,
    yaw = 0,
    pitch = 0,
  ) {
    pose.position.set(px - x, py - y, pz - z)
    pose.scale.set(width, height, depth)
    pose.rotation.set(pitch, yaw, roll, 'YXZ')
    pose.updateMatrix()
    pieces.push({ matrix: pose.matrix.clone(), color: new THREE.Color(color) })
  }
  function cast(geometry: THREE.SphereGeometry, material: THREE.Material) {
    if (pieces.length === 0) return
    const mesh = new THREE.InstancedMesh(geometry, material, pieces.length)
    pieces.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, color)
    })
    joint.add(mesh)
  }
  return { joint, oval, cast }
}

export type Clay = ReturnType<typeof clay>
type Oval = Clay['oval']
type Pair = Record<Side, Clay>

/** Limbs that move on their own. Everything else is part of the head or the torso. */
export interface Parts {
  head: Clay
  torso: Clay
  tail: Clay
  ears: Pair
  arms: Pair
  legs: Pair
  feet: Pair
}

export function pair(make: (side: Side) => Clay): Pair {
  return { [-1]: make(-1), 1: make(1) }
}

/** Height of the eyes on the face: the joint they close about. */
export const eyeLine = (kind: Kind) => (kind === 'firefly-creek' ? 0.195 : 0)

export function face(kind: Kind, head: Oval, eyes: Oval, lids: Oval) {
  const frog = kind === 'firefly-creek'
  const bear = kind === 'cloud-forest'
  const bird = kind === 'bamboo-rain'
  const pangolin = kind === 'starry-paddies'
  const dolphin = kind === 'moon-tide'
  if (pangolin) {
    head(0x86371e, 0, 0.081, -0.094, 0.563, 0.409, 0.494)
    head(fur[kind], 0, -0.084, 0.039, 0.538, 0.392, 0.438)
  } else {
    head(fur[kind], 0, 0, 0, 0.58, 0.48, 0.47)
  }

  for (const s of sides) {
    const x = s * (frog ? 0.299 : 0.243)
    const y = eyeLine(kind)
    const z = frog ? 0.453 : 0.43
    const yaw = s * (frog ? 0.12 : 0.38)
    if (frog) {
      head(fur[kind], x, y, 0.145, 0.263, 0.28, 0.256)
      head(cream, x, y, 0.342, 0.18, 0.18, 0.115)
    } else if (bear || bird) {
      head(bird ? gold : 0xcb936d, x, 0.141, 0.41, 0.07, 0.035, 0.026, -s * 0.27, yaw)
      head(bird ? 0xf99e33 : 0xb78268, x, y, z, 0.108, 0.117, 0.03, 0, yaw)
    } else if (kind === 'pup' && s === -1) {
      head(0x9b5137, x, 0.035, 0.398, 0.155, 0.179, 0.07, -0.34, yaw)
    }
    eyes(0x291c30, x, y, z + 0.016, 0.068, 0.091, 0.048, 0, yaw)
    eyes(0xfffcee, x - 0.017, y + 0.032, z + 0.059, 0.024, 0.025, 0.013)
    // Arc around the muzzle so the eyelashes remain visible in three-quarter views.
    for (const k of [-1, 0, 1]) {
      lids(
        dark,
        x + 0.048 * k,
        y + 0.017 * Math.abs(k) - 0.014,
        z + 0.039 - Math.tan(yaw) * 0.05 * k,
        0.047,
        0.02,
        0.02,
        0.55 * k,
        yaw,
      )
    }
    head(peach, s * 0.345, -0.108, 0.366, 0.095, 0.055, 0.031, 0.18 * s, s * 0.55)
  }

  if (bird) {
    head(0xd9412e, 0, -0.135, 0.51, 0.107, 0.055, 0.125)
    head(0xff682f, 0, -0.073, 0.523, 0.135, 0.072, 0.163)
  } else if (frog || dolphin) {
    head(cream, 0, -0.192, 0.348, 0.358, 0.196, dolphin ? 0.309 : 0.14)
    if (dolphin) head(fur[kind], 0, -0.085, 0.505, 0.246, 0.102, 0.17)
    for (const s of sides) {
      head(dark, s * 0.063, -0.116, dolphin ? 0.66 : 0.485, 0.078, 0.016, 0.013, s * 0.27, s * 0.21)
    }
  } else {
    const nose = pangolin ? 0.726 : 0.57
    head(cream, 0, -0.117, 0.444, pangolin ? 0.155 : 0.195, 0.145, nose - 0.44)
    head(kind === 'bunny' ? 0xcf605a : dark, 0, -0.07, nose, 0.073, 0.05, 0.039)
    for (const s of sides) {
      head(dark, s * 0.024, -0.15, nose - 0.003, 0.034, 0.014, 0.014, -s * 0.32)
      head(dark, s * 0.063, -0.147, nose - 0.017, 0.031, 0.013, 0.013, s * 0.54, s * 0.43)
    }
  }
}

/** Where the tail leaves the body: it sways about this point. */
export const tailRoot: Partial<Record<Kind, [number, number, number]>> = {
  'moon-tide': [0.14, 0.12, -0.16],
  'bamboo-rain': [0.1, 0.2, -0.3],
  'starry-paddies': [0.2, 0.2, -0.2],
  cat: [0.38, 0.08, -0.15],
}

export function markings(kind: Kind, parts: Parts) {
  const coat = fur[kind]
  const head = parts.head.oval
  const torso = parts.torso.oval
  const tail = parts.tail.oval
  for (const s of sides) {
    const ear = parts.ears[s].oval
    const leg = parts.legs[s].oval
    switch (kind) {
      case 'cloud-forest':
        ear(coat, s * 0.403, 0.345, -0.038, 0.196, 0.2, 0.135)
        ear(0xbd7759, s * 0.41, 0.363, 0.038, 0.125, 0.126, 0.076)
        torso(cream, s * 0.114, 0.426, 0.361, 0.16, 0.042, 0.045, s * 0.51, s * 0.23)
        break
      case 'firefly-creek':
        leg(coat, s * 0.396, 0.24, 0.021, 0.174, 0.25, 0.209, -s * 0.82)
        for (let i = 0; i < 3; i++) {
          leg(0xc1e574, s * (0.254 + i * 0.077), 0.082, 0.462, 0.05, 0.049, 0.07)
          parts.feet[s].oval(0xc1e574, s * (0.13 + i * 0.09), 0.05, 0.3 - 0.03 * i, 0.055, 0.05, 0.08)
        }
        break
      case 'moon-tide':
        tail(0xffad99, 0.743 + s * 0.134, 0.672, -0.31, 0.227, 0.096, 0.12, s * 0.93 - 0.07)
        head(0xffb39e, s * 0.27, 0.135, 0.398, 0.056, 0.023, 0.018, -s * 0.2, s * 0.4)
        break
      case 'bamboo-rain':
        tail(0x294b99, 0.48 + 0.07 * s, 0.238, -0.362, 0.494, 0.101, 0.126, 0.33 + s * 0.17)
        tail(cream, 0.765 + 0.051 * s, 0.332 + 0.077 * s, -0.36, 0.049, 0.099, 0.135, 0.33 + s * 0.17)
        head(0x415da9, s * 0.467, 0.08, -0.052, 0.117, 0.231, 0.206, s * 0.38)
        parts.arms[s].oval(0x24489b, s * 0.432, 0.312, 0.193, 0.111, 0.18, 0.132, s * 0.68)
        break
      case 'starry-paddies':
        head(0x8a442f, s * 0.492, 0.034, 0.093, 0.119, 0.136, 0.132)
        for (let i = 0; i < 3; i++) {
          const a = (i + 1) * 0.4
          head(0xc16a36, 0.452 * Math.sin(a) * s, 0.357 * Math.cos(a), 0.106, 0.135, 0.102, 0.321, -s * a, 0, 0.311)
          head(
            0x8b4024,
            0.503 * Math.sin(a - 0.203) * s,
            0.403 * Math.cos(a - 0.203),
            -0.018,
            0.134,
            0.126,
            0.404,
            -s * a,
            0,
            0.17,
          )
          head(0xac5c32, 0.527 * Math.sin(a) * s, 0.436 * Math.cos(a), -0.153, 0.13, 0.128, 0.281, -s * a)
        }
        torso(0x98512f, s * 0.319, 0.44, -0.188, 0.216, 0.38, 0.252, s * 0.233)
        break
      case 'bunny':
        ear(coat, s * 0.23, 0.511, 0, 0.14, 0.347, 0.119, -s * 0.18)
        ear(0xff9a89, s * 0.239, 0.544, 0.071, 0.079, 0.255, 0.066, -s * 0.18)
        break
      case 'cat':
        ear(coat, s * 0.366, 0.342, 0, 0.18, 0.262, 0.156, -s * 0.35)
        ear(0xf87553, s * 0.389, 0.377, 0.093, 0.104, 0.16, 0.083, -s * 0.35)
        head(0xd26027, s * 0.137, 0.343, 0.3, 0.04, 0.134, 0.041, -s * 0.25, 0, -0.86)
        for (const k of [-1, 1]) {
          head(0xa64626, s * 0.504, -0.089 + k * 0.047, 0.32, 0.129, 0.013, 0.015, s * k * 0.17)
        }
        break
      case 'pup':
        ear(0x93432b, s * 0.512, 0.106, 0.044, 0.166, 0.349, 0.192, s * 0.33)
        head(cream, s * 0.225, 0.165, 0.405, 0.066, 0.036, 0.026, -s * 0.19, s * 0.39)
        break
    }
  }
  if (kind === 'firefly-creek') {
    head(0x48964f, 0, 0.454, -0.016, 0.274, 0.042, 0.207, 0.132)
    head(0xff8a77, 0.012, 0.511, -0.012, 0.103, 0.074, 0.087)
  } else if (kind === 'moon-tide') {
    tail(0xffbaa7, 0.497, 0.247, -0.237, 0.384, 0.164, 0.211, 0.462)
    tail(0xffb9a3, 0.694, 0.443, -0.302, 0.138, 0.263, 0.147, -0.32)
    head(0xffb79f, 0, 0.378, -0.17, 0.061, 0.232, 0.139, 0, 0, -0.4)
  } else if (kind === 'bamboo-rain') {
    head(coat, -0.025, 0.43, -0.032, 0.088, 0.151, 0.102, -0.51)
  } else if (kind === 'starry-paddies') {
    head(0xc16a36, 0, 0.342, 0.166, 0.128, 0.087, 0.306, 0, 0, 0.397)
    head(0xae5d32, 0, 0.465, -0.116, 0.146, 0.094, 0.315)
    for (let i = 0; i < 5; i++) {
      const size = 0.22 - i * 0.033
      tail(i % 2 ? 0xbb6335 : 0xd47d40, 0.265 + 0.145 * i, size, -0.226, 0.123, size, size, -0.48)
    }
  } else if (kind === 'bunny') {
    for (let i = 0; i < 5; i++) {
      const a = (2 * Math.PI * i) / 5
      head(0xfffbed, -0.375 + 0.084 * Math.sin(a), 0.332 + 0.084 * Math.cos(a), 0.235, 0.059, 0.084, 0.051, -a)
    }
    head(gold, -0.375, 0.332, 0.281, 0.07, 0.069, 0.053)
  } else if (kind === 'cat') {
    head(0xd26027, 0, 0.329, 0.324, 0.044, 0.166, 0.041, 0, 0, -0.76)
    tail(coat, 0.487, 0.29, -0.15, 0.132, 0.347, 0.132, -0.56)
    tail(cream, 0.61, 0.492, -0.15, 0.13, 0.146, 0.137, -0.56)
  }
}

/** The magpie's flight feathers, fanned about the shoulder. `raised` is how far the open wing turns from the folded one. */
export function feathers(s: Side, raised: number) {
  const fan = clay()
  const blues = [0x3463c2, 0x24489b, 0x3f74d6, 0x24489b]
  blues.forEach((blue, i) => {
    // On the open wing the first feather points up and the last one just below the horizon.
    const a = 0.72 - i * 0.33 - raised
    const roll = s * (a + Math.PI / 2)
    const reach = 0.56 - 0.05 * i
    for (const [color, r, width, length] of [
      [blue, reach, 0.125, 0.4],
      [cream, reach + 0.31, 0.08, 0.095],
    ]) {
      fan.oval(color, s * r * Math.cos(a), r * Math.sin(a), -0.05 - 0.03 * i, width, length, width * 0.5, roll)
    }
  })
  return fan
}

export function laptop(material: THREE.Material, bead: THREE.SphereGeometry) {
  const group = new THREE.Group()
  const metal = new THREE.MeshStandardMaterial({ color: 0xffb03a })
  const screen = new THREE.Mesh(new RoundedBoxGeometry(0.75, 0.415, 0.058, 2, 0.028), metal)
  screen.position.set(0, 0.311, 0.631)
  screen.rotation.x = 0.2
  const base = new THREE.Mesh(new RoundedBoxGeometry(0.75, 0.068, 0.408, 2, 0.028), metal)
  base.position.set(0, 0.093, 0.386)
  const leaf = clay()
  leaf.oval(cream, -0.049, 0.296, 0.667, 0.046, 0.085, 0.016, 0.72, 0, 0.2)
  leaf.oval(cream, 0.044, 0.329, 0.674, 0.05, 0.112, 0.016, -0.51, 0, 0.2)
  leaf.cast(bead, material)
  group.add(base, screen, leaf.joint)
  return group
}
