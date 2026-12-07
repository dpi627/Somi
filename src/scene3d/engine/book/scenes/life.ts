// Things in a spread that move on their own. Positions are in page space (x across, y up from the page, z from the
// spine). Each keeps its own clock that stops under reduced motion, and hides while its spread is not fully open.
import * as THREE from 'three'
import { rng } from '../../../../vendor/papercraft/paperkit-2d.js'
import type { WorldState } from '../../../contract'
import type { SceneSpec } from './kit'

export type Life = NonNullable<SceneSpec['life']>

interface Box3 {
  readonly x: readonly [number, number]
  readonly y: readonly [number, number]
  readonly z: readonly [number, number]
}

const span = (r: () => number, [a, b]: readonly [number, number]) => a + r() * (b - a)

/** A glowing colour for MeshBasicMaterial: above 1, so the lens blooms it into a bokeh disc out of focus. */
const hot = (hex: string, k: number) => new THREE.Color(hex).multiplyScalar(k)

/** Runs a life's step on its own clock: still under reduced motion, hidden until the spread stands open. */
function lifeOf(root: THREE.Object3D, step: (dt: number, t: number) => void, dispose: () => void): Life {
  let clock = 0
  let primed = false
  return {
    root,
    tick(dt, _t, state: WorldState, open: number) {
      root.visible = open > 0.97
      if (!root.visible) return
      if (!state.reducedMotion || !primed) {
        clock += state.reducedMotion ? 0 : dt
        step(state.reducedMotion ? 0 : dt, clock)
        primed = true
      }
    },
    dispose,
  }
}

/** Fireflies: warm points wandering slowly, each pulsing on its own beat. */
export function fireflies(count: number, box: Box3, color = '#e6ef8c'): Life {
  const r = rng(71)
  const root = new THREE.Group()
  root.name = 'fireflies'
  const geometry = new THREE.SphereGeometry(0.07, 8, 6)
  const material = new THREE.MeshBasicMaterial({ color: hot(color, 2.6) })
  const flies = Array.from({ length: count }, () => {
    const mesh = new THREE.Mesh(geometry, material)
    root.add(mesh)
    return {
      mesh,
      home: new THREE.Vector3(span(r, box.x), span(r, box.y), span(r, box.z)),
      phase: r() * 10,
      speed: 0.25 + r() * 0.3,
      beat: 2.2 + r() * 2.4,
    }
  })
  return lifeOf(
    root,
    (_dt, t) => {
      for (const fly of flies) {
        const a = t * fly.speed + fly.phase
        fly.mesh.position.set(
          fly.home.x + Math.sin(a) * 0.9 + Math.sin(a * 2.3) * 0.25,
          fly.home.y + Math.sin(a * 0.7 + 1) * 0.45,
          fly.home.z + Math.cos(a * 0.8) * 0.6,
        )
        const pulse = Math.max(0, Math.sin(((t + fly.phase) / fly.beat) * Math.PI * 2))
        fly.mesh.scale.setScalar(0.35 + pulse * 0.9)
      }
    },
    () => {
      geometry.dispose()
      material.dispose()
    },
  )
}

/** A five-petalled blossom (油桐花) as a flat shape. */
function blossomGeometry() {
  const shape = new THREE.Shape()
  for (let i = 0; i <= 60; i += 1) {
    const a = (i / 60) * Math.PI * 2
    const rad = 0.13 * (0.55 + 0.45 * Math.abs(Math.cos((a * 5) / 2)))
    if (i === 0) shape.moveTo(Math.cos(a) * rad, Math.sin(a) * rad)
    else shape.lineTo(Math.cos(a) * rad, Math.sin(a) * rad)
  }
  return new THREE.ShapeGeometry(shape)
}

/** Blossoms drifting down from the trees, tumbling, resting on the page a while, then falling again. */
export function fallingBlossoms(count: number, from: Box3, land = 0.03): Life {
  const r = rng(29)
  const root = new THREE.Group()
  root.name = 'blossoms'
  const geometry = blossomGeometry()
  const material = new THREE.MeshLambertMaterial({ color: '#f6ecd6', side: THREE.DoubleSide, emissive: '#3a3020' })
  const petals = Array.from({ length: count }, (_, i) => {
    const mesh = new THREE.Mesh(geometry, material)
    root.add(mesh)
    const petal = { mesh, x: 0, y: 0, z: 0, spin: 0, rest: 0, speed: 0.3, sway: r() * 6 }
    const respawn = (scatter: boolean) => {
      petal.x = span(r, from.x)
      petal.z = span(r, from.z)
      petal.y = scatter ? span(r, [land, from.y[1]]) : span(r, from.y)
      petal.speed = 0.22 + r() * 0.2
      petal.rest = 0
    }
    respawn(true)
    petal.spin = i
    return Object.assign(petal, { respawn })
  })
  return lifeOf(
    root,
    (dt, t) => {
      for (const p of petals) {
        if (p.y > land) {
          p.y = Math.max(land, p.y - p.speed * dt)
          p.spin += dt * 1.4
        } else {
          p.rest += dt
          if (p.rest > 4) p.respawn(false)
        }
        const falling = p.y > land ? 1 : 0
        p.mesh.position.set(p.x + Math.sin(t * 0.9 + p.sway) * 0.35 * falling, p.y, p.z + Math.cos(t * 0.7 + p.sway) * 0.2 * falling)
        // flat on the page once landed, tumbling on the way down
        p.mesh.rotation.set(-Math.PI / 2 + falling * Math.sin(p.spin) * 1.1, p.spin * 0.6 * falling, p.sway)
      }
    },
    () => {
      geometry.dispose()
      material.dispose()
    },
  )
}

/** Rain: thin streaks falling through the spread, and drops gathering and falling from an eave. */
export function rain(count: number, box: Box3, drips: ReadonlyArray<readonly [number, number, number]> = []): Life {
  const r = rng(53)
  const root = new THREE.Group()
  root.name = 'rain'
  const length = 0.42
  const positions = new Float32Array(count * 6)
  const drops = Array.from({ length: count }, () => ({ x: span(r, box.x), y: span(r, box.y), z: span(r, box.z), v: 7 + r() * 3 }))
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const material = new THREE.LineBasicMaterial({ color: '#b8cbe0', transparent: true, opacity: 0.5, depthWrite: false })
  const streaks = new THREE.LineSegments(geometry, material)
  streaks.frustumCulled = false
  root.add(streaks)

  const dripGeometry = new THREE.SphereGeometry(0.05, 8, 6)
  const dripMaterial = new THREE.MeshLambertMaterial({ color: '#cfdcea', emissive: '#4a5a70' })
  const eave = drips.map(([x, y, z], i) => {
    const mesh = new THREE.Mesh(dripGeometry, dripMaterial)
    root.add(mesh)
    return { mesh, x, y, z, t: i * 0.7 }
  })

  return lifeOf(
    root,
    (dt) => {
      drops.forEach((d, i) => {
        d.y -= d.v * dt
        if (d.y < box.y[0]) {
          d.y = box.y[1]
          d.x = span(r, box.x)
          d.z = span(r, box.z)
        }
        // slanted a touch by the wind
        positions.set([d.x, d.y, d.z, d.x - 0.05, d.y + length, d.z - 0.02], i * 6)
      })
      geometry.attributes.position.needsUpdate = true
      for (const drop of eave) {
        // swell on the eave for a moment, then fall
        drop.t = (drop.t + dt) % 2.2
        const fall = Math.max(0, drop.t - 1.2)
        drop.mesh.position.set(drop.x, Math.max(0.03, drop.y - 0.5 * 9.8 * fall * fall), drop.z)
        drop.mesh.scale.setScalar(fall > 0 ? 1 : 0.4 + drop.t / 2)
      }
    },
    () => {
      geometry.dispose()
      material.dispose()
      dripGeometry.dispose()
      dripMaterial.dispose()
    },
  )
}

/** Sky lanterns (天燈) rising slowly from behind the farmstead and drifting off the top of the sky. */
export function skyLanterns(count: number, box: Box3): Life {
  const r = rng(17)
  const root = new THREE.Group()
  root.name = 'lanterns'
  const geometry = new THREE.CylinderGeometry(0.26, 0.17, 0.5, 10, 1, true)
  geometry.translate(0, 0.25, 0)
  const paper = new THREE.MeshBasicMaterial({ color: hot('#f2b55e', 1.9), side: THREE.DoubleSide })
  const lanterns = Array.from({ length: count }, (_, i) => {
    const mesh = new THREE.Mesh(geometry, paper)
    root.add(mesh)
    return { mesh, x: span(r, box.x), z: span(r, box.z), y: box.y[0] + ((box.y[1] - box.y[0]) * i) / count, speed: 0.18 + r() * 0.1, phase: r() * 6 }
  })
  return lifeOf(
    root,
    (dt, t) => {
      for (const l of lanterns) {
        l.y += l.speed * dt
        if (l.y > box.y[1]) {
          l.y = box.y[0]
          l.x = span(r, box.x)
        }
        const k = (l.y - box.y[0]) / (box.y[1] - box.y[0])
        l.mesh.position.set(l.x + Math.sin(t * 0.3 + l.phase) * 0.5, l.y, l.z)
        // smaller as they climb away
        l.mesh.scale.setScalar(1 - k * 0.55)
        l.mesh.rotation.z = Math.sin(t * 0.6 + l.phase) * 0.08
      }
    },
    () => {
      geometry.dispose()
      paper.dispose()
    },
  )
}

/** Moonlight glinting on the sea: flat sparks along the moon's path that flare and fade. */
export function glints(count: number, box: Box3, color = '#f3ead2'): Life {
  const r = rng(91)
  const root = new THREE.Group()
  root.name = 'glints'
  const geometry = new THREE.PlaneGeometry(0.34, 0.06)
  geometry.rotateX(-Math.PI / 2)
  const material = new THREE.MeshBasicMaterial({ color: hot(color, 2.2) })
  const sparks = Array.from({ length: count }, () => {
    const z = span(r, box.z)
    // the path narrows toward the horizon (the spine)
    const width = 0.4 + ((z - box.z[0]) / (box.z[1] - box.z[0])) * (box.x[1] - box.x[0]) * 0.5
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set((box.x[0] + box.x[1]) / 2 + (r() - 0.5) * width, box.y[0], z)
    root.add(mesh)
    return { mesh, phase: r() * 10, beat: 1.4 + r() * 2 }
  })
  return lifeOf(
    root,
    (_dt, t) => {
      for (const s of sparks) {
        const k = Math.max(0, Math.sin(((t + s.phase) / s.beat) * Math.PI * 2))
        s.mesh.scale.set(0.3 + k, 1, 0.3 + k)
        s.mesh.visible = k > 0.05
      }
    },
    () => {
      geometry.dispose()
      material.dispose()
    },
  )
}

/** Several lives as one. */
export function together(...lives: Life[]): Life {
  const root = new THREE.Group()
  for (const life of lives) root.add(life.root)
  return {
    root,
    tick(dt, t, state, open) {
      for (const life of lives) life.tick(dt, t, state, open)
    },
    dispose() {
      for (const life of lives) life.dispose()
    },
  }
}
