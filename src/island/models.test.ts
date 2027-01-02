import { describe, expect, it } from 'vitest'
import { Box3, InstancedMesh, Matrix4, Mesh, Vector3, type Object3D } from 'three'
import { TRACK_IDS } from '../data/tracks'
import { HOVER, storybook } from './book'
import { CLASP_TIP, clasp } from './clasp'
import { makeFriend, poseAt } from './friends'
import { albumProps, habitat } from './habitat'
import { release } from './toys'

/** The space taken up by what is actually drawn, vertex by vertex: rotated limbs would inflate a box of boxes. */
function drawn(root: Object3D): Box3 {
  root.updateMatrixWorld(true)
  const box = new Box3()
  const at = new Matrix4()
  const point = new Vector3()
  root.traverseVisible((node) => {
    if (!(node instanceof Mesh)) return
    const { position } = node.geometry.attributes
    for (let copy = 0; copy < (node instanceof InstancedMesh ? node.count : 1); copy++) {
      at.copy(node.matrixWorld)
      if (node instanceof InstancedMesh) at.multiply(node.getMatrixAt(copy, new Matrix4()))
      for (let i = 0; i < position.count; i++) box.expandByPoint(point.fromBufferAttribute(position, i).applyMatrix4(at))
    }
  })
  return box
}

describe('story islands', () => {
  it.each(TRACK_IDS)('batches the geometry and keeps all seasonal variants on the page for %s', (id) => {
    for (const season of ['spring', 'summer', 'autumn', 'winter'] as const) {
      const model = habitat(id, { season, mode: 'sleep', light: 'day', friend: 'pup', crowned: false })
      const bounds = new Box3().setFromObject(model)
      expect(bounds.min.x).toBeGreaterThan(-5.4)
      expect(bounds.max.x).toBeLessThan(5.4)
      expect(bounds.max.y).toBeLessThan(5)
      expect(bounds.min.y).toBeGreaterThan(-0.2)
      expect(model.children.length).toBeLessThan(16)
      expect(model.children.every((node) => node instanceof InstancedMesh)).toBe(true)
      release(model)
    }
  })

  it.each(TRACK_IDS)('swaps the belongings of one album for those of the other on %s', (id) => {
    const props = albumProps(id)
    const shown = () => {
      let meshes = 0
      props.root.traverseVisible((node) => {
        if (node instanceof Mesh) meshes++
      })
      return meshes
    }
    props.show(1)
    expect(shown()).toBeGreaterThan(0)
    const bounds = drawn(props.root)
    expect(bounds.min.y).toBeGreaterThan(0.2)
    expect(bounds.max.x).toBeLessThan(4)
    // Nothing of either album is out at the half-way mark, so the two never overlap.
    props.show(0.5)
    expect(shown()).toBe(0)
    props.show(0)
    expect(shown() > 0).toBe(id === 'cloud-forest')
    release(props.root)
  })

  it('keeps all the book vertices finite and disposes allocated meshes', () => {
    const { root } = storybook()
    let pending = 0
    root.traverse((obj) => {
      if (!(obj instanceof Mesh)) return
      expect(obj.geometry.attributes.position.array.every(Number.isFinite)).toBe(true)
      if (obj instanceof InstancedMesh) {
        pending++
        obj.addEventListener('dispose', () => pending--)
      }
    })
    expect(pending).toBeGreaterThan(0)
    release(root)
    expect(pending).toBe(0)
  })
})

describe('storybook', () => {
  const book = storybook()
  const sizeAt = (shut: number) => {
    const { rise, near } = book.pose(shut)
    const bounds = drawn(book.root)
    return { rise, near, bounds, size: bounds.getSize(new Vector3()) }
  }

  it('lies open with the clasp flat beside it, and stands shut with the clasp round its edge', () => {
    const open = sizeAt(0)
    expect(open).toMatchObject({ rise: 1, near: 0 })
    expect(open.size.y).toBeLessThan(1.2)
    expect(-open.bounds.min.x).toBeCloseTo(5.39, 1)
    expect(open.bounds.max.x).toBeCloseTo(CLASP_TIP, 1)

    const shut = sizeAt(1)
    expect(shut).toMatchObject({ rise: 0, near: 1 })
    expect(shut.size.y).toBeGreaterThan(5.9)
    expect(shut.size.x).toBeLessThan(5.6)
    // Held up in front of the reader, where the camera is looking.
    const middle = shut.bounds.getCenter(new Vector3())
    expect(middle.distanceTo(HOVER)).toBeLessThan(0.45)
  })

  it('moves between the two without a jump, and retraces its steps when the reader changes their mind', () => {
    const steps = 130
    const corners = Array.from({ length: steps + 1 }, (_, i) => {
      const { bounds } = sizeAt(i / steps)
      return [...bounds.min.toArray(), ...bounds.max.toArray()]
    })
    const jumps = corners.slice(1).map((next, i) => Math.max(...next.map((v, k) => Math.abs(v - corners[i][k]))))
    // The cover travels some ten units in 1.3 seconds. At 100 steps a second no step may leap.
    expect(Math.max(...jumps)).toBeLessThan(0.45)
    const back = sizeAt(0.5).bounds
    expect([...back.min.toArray(), ...back.max.toArray()]).toEqual(corners[steps / 2])
  })

  it('puts the scene away before the cover turns', () => {
    expect(sizeAt(0.13).rise).toBeLessThan(0.6)
    expect(sizeAt(0.26).rise).toBe(0)
    expect(sizeAt(0.16).size.y).toBeLessThan(1.2)
  })

  it('raises the end of the flat strap under the pointer', () => {
    const { root, pose } = clasp()
    pose(0, 0, 0)
    const flat = drawn(root).max
    pose(0, 1, 0)
    const lifted = drawn(root).max
    expect(lifted.y).toBeGreaterThan(flat.y + 0.25)
    expect(lifted.x).toBeGreaterThan(flat.x - 0.3)
    release(root)
  })
})

describe('friends', () => {
  const ASLEEP = poseAt(0)
  const AT_WORK = poseAt(1)

  it('opens the eyes first and brings out the laptop last, and packs up in the opposite order', () => {
    expect(ASLEEP).toEqual({ eyes: 0, stand: 0, laptop: 0, rest: 0 })
    expect(AT_WORK).toEqual({ eyes: 1, stand: 1, laptop: 1, rest: 0 })
    const awake = poseAt(0.3)
    expect(awake.eyes).toBe(1)
    expect(awake.stand).toBeLessThan(1)
    expect(awake.laptop).toBe(0)
    expect(poseAt(0.15).eyes).toBeCloseTo(0.5)
  })

  it.each(TRACK_IDS)('gets %s up for work with its feet still on the ground', (id) => {
    const friend = makeFriend(id)
    const asleep = drawn(friend.root)
    friend.tick(0, AT_WORK, false)
    const working = drawn(friend.root)
    expect(working.max.y).toBeGreaterThan(asleep.max.y + 0.25)
    // The dolphin's tail dips into the water it stands on.
    if (id !== 'moon-tide') expect(Math.abs(working.min.y - asleep.min.y)).toBeLessThan(0.06)
    if (id === 'bamboo-rain') {
      expect(working.min.x).toBeLessThan(asleep.min.x - 0.4)
      expect(working.max.x).toBeGreaterThan(asleep.max.x + 0.1)
    }
    friend.tick(0, ASLEEP, false)
    expect(drawn(friend.root)).toEqual(asleep)
    release(friend.root)
  })

  it.each([...TRACK_IDS, 'bunny', 'cat', 'pup'] as const)('moves %s all the time, more slowly asleep than awake', (id) => {
    const friend = makeFriend(id)
    /** How far the head and body travel in ten seconds. */
    const travel = (pose: typeof ASLEEP) => {
      let sum = 0
      let still = 0
      let last: number[] | null = null
      for (let t = 0; t <= 10; t += 0.5) {
        friend.tick(t, pose, false)
        friend.root.updateMatrixWorld(true)
        const now = friend.head.matrixWorld.toArray()
        const step = last ? Math.hypot(...now.map((v, i) => v - last![i])) : 1
        if (step < 1e-5) still++
        if (last) sum += step
        last = now
      }
      expect(still).toBe(0)
      return sum
    }
    const sleeping = travel(ASLEEP)
    expect(travel(AT_WORK)).toBeGreaterThan(sleeping * 2)
    release(friend.root)
  })

  it('holds a pose for as long as the clock stands still, as it does under reduced motion', () => {
    const friend = makeFriend('cat')
    friend.tick(0, AT_WORK, true)
    const before = drawn(friend.root)
    friend.tick(3, AT_WORK, true)
    expect(drawn(friend.root)).not.toEqual(before)
    friend.tick(0, AT_WORK, true)
    expect(drawn(friend.root)).toEqual(before)
    release(friend.root)
  })
})
