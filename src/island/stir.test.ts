import { InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { SHAKE_MS, STIR_MS } from '../scene3d/timings'
import { DUST_MS, goldDust, pageLight, stirAt } from './stir'
import { release } from './toys'

describe('a stir of the shut book', () => {
  const at = (ms: number) => stirAt(ms)
  const moments = (from: number, to: number) => Array.from({ length: 200 }, (_, i) => from + ((to - from) * i) / 199)

  it('shakes, glows and wakes the friend on the cover together', () => {
    const shaking = moments(300, SHAKE_MS - 200).map(at)
    expect(Math.max(...shaking.map((s) => s.rock))).toBeGreaterThan(0.045)
    expect(Math.min(...shaking.map((s) => s.rock))).toBeLessThan(-0.045)
    expect(Math.min(...shaking.map((s) => s.glow))).toBeGreaterThan(0.5)
    expect(Math.min(...shaking.map((s) => s.eyes))).toBe(1)
  })

  it('keeps the eyes open for most of a second after the book is still, then shuts them slowly', () => {
    for (const ms of moments(SHAKE_MS, SHAKE_MS + 790)) {
      const { rock, hop, eyes } = at(ms)
      expect([Math.abs(rock), hop, eyes]).toEqual([0, 0, 1])
    }
    expect(at(STIR_MS - 250).eyes).toBeCloseTo(0.5)
    expect(at(STIR_MS).eyes).toBe(0)
  })

  it('is at rest before it begins and after it ends', () => {
    for (const ms of [0, STIR_MS, DUST_MS]) {
      const { rock, hop, glow, eyes } = at(ms)
      expect([rock, hop, glow, eyes].map(Math.abs)).toEqual([0, 0, 0, 0])
    }
  })
})

describe('light and gold dust', () => {
  it('lets light out past the pages only while they glow', () => {
    const { mesh, tick } = pageLight()
    expect(mesh.visible).toBe(false)
    tick(1, 1)
    expect(mesh.visible).toBe(true)
    mesh.geometry.computeBoundingBox()
    const lit = mesh.geometry.boundingBox!.max.x
    tick(1, 0.3)
    mesh.geometry.computeBoundingBox()
    expect(mesh.geometry.boundingBox!.max.x).toBeLessThan(lit)
    expect(Array.from(mesh.geometry.attributes.position.array).every(Number.isFinite)).toBe(true)
    tick(2, 0)
    expect(mesh.visible).toBe(false)
    release(mesh)
  })

  it('pours the dust out during the shake and lets the last of it fall, the same way every time', () => {
    const { root, tick } = goldDust(new Quaternion())
    const grains = root.children[0] as InstancedMesh
    /** The grains in the air and their mean height. */
    const air = (ms: number) => {
      tick(ms)
      if (!root.visible) return { count: 0, height: 0 }
      const m = new Matrix4(), p = new Vector3(), q = new Quaternion(), s = new Vector3()
      const heights: number[] = []
      for (let i = 0; i < grains.count; i++) {
        grains.getMatrixAt(i, m)
        m.decompose(p, q, s)
        if (s.x > 0) heights.push(p.y)
      }
      return { count: heights.length, height: heights.reduce((a, b) => a + b, 0) / heights.length }
    }
    expect(air(0).count).toBe(0)
    const during = air(SHAKE_MS * 0.7)
    expect(during.count).toBeGreaterThan(60)
    const after = air(SHAKE_MS + 900)
    expect(after.count).toBeGreaterThan(0)
    expect(after.height).toBeLessThan(during.height - 0.5)
    expect(air(SHAKE_MS * 0.7)).toEqual(during)
    expect(air(DUST_MS).count).toBe(0)
    release(root)
  })
})
