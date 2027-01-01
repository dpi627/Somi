import { Group, InstancedMesh, MeshBasicMaterial, Object3D, SphereGeometry } from 'three'
import type { WorldState } from '../scene3d/contract'
import { toys } from './toys'

/** One dynamic batch, reusing a single transform for all the droplets or fireflies. */
export function pageEffects() {
  const root = new Group()
  const lantern = new Group()
  const t = toys()
  t.box(lantern, '#ff693a', 0, 0, 0, 0.57, 0.7, 0.55)
  t.box(lantern, '#ffda82', 0, -0.04, 0, 0.576, 0.44, 0.56)
  t.orb(lantern, '#ffac30', 0, -0.39, 0, 0.09, 0.14, 0.09)
  t.bake(lantern)
  const mat = new MeshBasicMaterial({ transparent: true, opacity: 0.8, depthWrite: false })
  const particles = new InstancedMesh(new SphereGeometry(1, 6, 4), mat, 32)
  particles.frustumCulled = false
  const pose = new Object3D()
  root.add(lantern, particles)
  let completion: number | undefined

  function tick(state: WorldState, time: number) {
    const { sceneId } = state.book
    if (state.status !== 'completed') completion = undefined
    lantern.visible = state.status === 'completed'
    if (lantern.visible) {
      completion ??= time
      const u = state.reducedMotion ? 1 : Math.min(1, (time - completion) / 4)
      lantern.position.set(2.14 - 0.52 * u, 1 + u * 2.9, 1.51)
      lantern.rotation.z = 0.12 * Math.sin(time * 2)
    }
    const rain = sceneId === 'bamboo-rain'
    const glow = sceneId === 'firefly-creek' || sceneId === 'starry-paddies'
    particles.visible = !state.reducedMotion && (rain || glow)
    if (!particles.visible) return
    mat.color.set(rain ? '#d9faff' : '#fffd86')
    particles.count = rain ? 32 : 14
    for (let i = 0; i < particles.count; i++) {
      const u = (time * (rain ? 0.86 : 0.18) + i * 0.618) % 1
      const x = ((i * 3.722) % 8) - 4
      const z = ((i * 7.391) % 4) - 2
      if (rain) {
        pose.position.set(x + u * 0.36, 3.74 - u * 3.22, z)
        pose.scale.set(0.016, 0.109, 0.016)
        pose.rotation.z = 0.11
      } else {
        pose.position.set(x + 0.26 * Math.sin(i + time), 1.37 + 0.65 * Math.cos(time * 0.79 + i * 10), z)
        pose.scale.setScalar(0.058 * Math.sin(u * Math.PI))
      }
      pose.updateMatrix()
      particles.setMatrixAt(i, pose.matrix)
    }
    particles.instanceMatrix.needsUpdate = true
  }
  return { root, tick }
}
