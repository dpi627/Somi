import type { DeskWorld, DeskWorldFactory, DeskWorldOptions, HotspotRects, PickHit, WorldState } from '../../scene3d/contract'

/** Stands in for the three.js desk world in jsdom: records every state it is given and answers picks on cue. */
export class FakeDeskWorld implements DeskWorld {
  static instances: FakeDeskWorld[] = []
  static readonly factory: DeskWorldFactory = (options) => new FakeDeskWorld(options)

  /** The most recently created world (the one SomiApp is drawing into). */
  static latest(): FakeDeskWorld {
    const world = FakeDeskWorld.instances.at(-1)
    if (!world) throw new Error('no desk world was created')
    return world
  }

  readonly states: WorldState[]
  readonly pickCalls: Array<[number, number]> = []
  /** What the next pick() reports, e.g. { kind: 'animal', trackId: 'cloud-forest' }. */
  pickResult: PickHit | null = null
  disposed = false
  private readonly listeners = new Set<(rects: HotspotRects) => void>()

  constructor(readonly options: DeskWorldOptions) {
    this.states = [options.initialState]
    FakeDeskWorld.instances.push(this)
  }

  get state(): WorldState {
    return this.states[this.states.length - 1]
  }

  setState(state: WorldState): void {
    this.states.push(state)
  }

  pick(clientX: number, clientY: number): PickHit | null {
    this.pickCalls.push([clientX, clientY])
    return this.pickResult
  }

  onLayout(listener: (rects: HotspotRects) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  /** Report hotspot rectangles, as the real world does after projecting its objects. */
  emitLayout(rects: HotspotRects): void {
    for (const listener of this.listeners) listener(rects)
  }

  dispose(): void {
    this.disposed = true
  }
}
