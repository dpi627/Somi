import { describe, expect, it } from 'vitest'
import { Box3, InstancedMesh, Mesh } from 'three'
import { TRACK_IDS } from '../data/tracks'
import { binding, closedBook } from './book'
import { makeFriend } from './friends'
import { habitat } from './habitat'
import { release } from './toys'

describe('story islands', () => {
  it.each(TRACK_IDS)('batches the geometry and keeps all seasonal variants on the page for %s', (id) => {
    for (const season of ['spring', 'summer', 'autumn', 'winter'] as const) {
      for (const mode of ['focus', 'sleep'] as const) {
        const model = habitat(id, { season, mode, light: 'day', friend: 'pup', crowned: false })
        const bounds = new Box3().setFromObject(model)
        expect(bounds.min.x).toBeGreaterThan(-5.4)
        expect(bounds.max.x).toBeLessThan(5.4)
        expect(bounds.max.y).toBeLessThan(5)
        expect(bounds.min.y).toBeGreaterThan(-0.2)
        expect(model.children.length).toBeLessThan(16)
        expect(model.children.every((node) => node instanceof InstancedMesh)).toBe(true)
        release(model)
      }
    }
  })
  it('keeps all the book vertices finite and disposes allocated meshes', () => {
    for (const model of [binding().book, closedBook()]) {
      let pending = 0
      model.traverse((obj) => {
        if (!(obj instanceof Mesh)) return
        expect(obj.geometry.attributes.position.array.every(Number.isFinite)).toBe(true)
        if (obj instanceof InstancedMesh) {
          pending++
          obj.addEventListener('dispose', () => pending--)
        }
      })
      expect(pending).toBeGreaterThan(0)
      release(model)
      expect(pending).toBe(0)
    }
  })
  it('freezes the companion pose when reduced motion is selected', () => {
    const friend = makeFriend('cat', false)
    friend.tick(0, true, true, false)
    const a = new Box3().setFromObject(friend.root)
    friend.tick(3, true, true, false)
    expect(new Box3().setFromObject(friend.root)).toEqual(a)
    release(friend.root)
  })
})
