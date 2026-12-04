import { describe, expect, it } from 'vitest'
import { FakeAudioContext } from '../../test/fakes/fakeAudioContext'
import { synthCrickets, synthDrip, synthFrogCall, synthPatter } from './bedTextures'
import { NatureBed } from './natureBeds'

function peakOf(data: Float32Array): number {
  let peak = 0
  for (const s of data) {
    expect(Number.isFinite(s)).toBe(true)
    peak = Math.max(peak, Math.abs(s))
  }
  return peak
}

describe('nature bed textures', () => {
  it('renders bounded, seeded textures', () => {
    expect(peakOf(synthPatter(8000, 2, 40, 1))).toBeCloseTo(0.8)
    expect(peakOf(synthDrip(8000, 2))).toBeCloseTo(0.7)
    expect(peakOf(synthCrickets(8000, 3, 3, 3))).toBeCloseTo(0.6)
    expect(peakOf(synthFrogCall(8000, 4))).toBeCloseTo(0.7)
    expect(synthDrip(8000, 5)).toEqual(synthDrip(8000, 5))
  })
})

describe('NatureBed', () => {
  it('builds every layer, schedules events ahead, and releases everything on dispose', () => {
    const ctx = new FakeAudioContext(8000)
    const dest = ctx.createGain()
    const bed = new NatureBed(ctx, dest, [
      { kind: 'wind', level: 1 },
      { kind: 'creek', level: 1 },
      { kind: 'tide', level: 1 },
      { kind: 'rain', level: 1 },
      { kind: 'crickets', level: 1 },
      { kind: 'drips', level: 1 },
      { kind: 'frogs', level: 1 },
    ])
    bed.start(0)
    bed.scheduleAhead(30)
    expect(bed.eventCount).toBeGreaterThan(5)
    const loops = ctx.bufferSources.filter((s) => s.loop)
    expect(loops.length).toBeGreaterThanOrEqual(9)

    // finished one-shots are released as time passes; ones still ahead are kept
    ctx.advanceTime(60)
    bed.scheduleAhead(61)
    const oneShots = ctx.bufferSources.filter((s) => !s.loop)
    const early = oneShots.filter((s) => (s.startedAt ?? 0) < 50)
    const ahead = oneShots.filter((s) => (s.startedAt ?? 0) > 60)
    expect(early.length).toBeGreaterThan(0)
    expect(early.every((s) => s.disconnected)).toBe(true)
    expect(ahead.every((s) => !s.disconnected)).toBe(true)

    bed.dispose()
    for (const loop of loops) expect(loop.stoppedAt).not.toBeNull()
    expect(ctx.gainNodes.filter((g) => g !== dest).every((g) => g.disconnected)).toBe(true)
  })
})
