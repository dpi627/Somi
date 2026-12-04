import { describe, expect, it } from 'vitest'
import { synthFeltPiano } from '../../vendor/papercraft/paper-music.js'
import { FakeAudioContext } from '../../test/fakes/fakeAudioContext'
import { feltBuffer, hasFeltBuffer, naturalFeltDuration, playBell, playFelt, playHarp } from './instruments'

describe('felt piano and voices', () => {
  it('synthesises a note that peaks at 0.92, is seeded and lasts its natural decay', () => {
    const a = synthFeltPiano(60, 7, 8000)
    const b = synthFeltPiano(60, 7, 8000)
    let peak = 0
    for (const s of a) peak = Math.max(peak, Math.abs(s))
    expect(peak).toBeCloseTo(0.92, 2)
    expect(a).toEqual(b)
    expect(a.length).toBe(Math.ceil(naturalFeltDuration(60) * 8000))
    expect(synthFeltPiano(36, 7, 8000).length).toBeGreaterThan(a.length) // the bass rings longer
  })

  it('synthesises each pitch once per context', () => {
    const ctx = new FakeAudioContext(8000)
    expect(hasFeltBuffer(ctx, 55, 3)).toBe(false)
    const first = feltBuffer(ctx, 55, 3)
    expect(hasFeltBuffer(ctx, 55, 3)).toBe(true)
    expect(feltBuffer(ctx, 55, 3)).toBe(first)
    expect(ctx.buffers).toHaveLength(1)
  })

  it('returns handles that stop and release every node of a voice', () => {
    const ctx = new FakeAudioContext(8000)
    const dest = ctx.createGain()
    const handles = [
      playFelt(ctx, dest, 60, 1, { vel: 0.3 }),
      playHarp(ctx, dest, 64, 1, { vel: 0.2 }),
      playBell(ctx, dest, 67, 1, { vel: 0.1 }),
    ]
    for (const handle of handles) {
      expect(handle.endAt).toBeGreaterThan(1)
      handle.stop(0.5)
      handle.dispose()
    }
    for (const osc of ctx.oscillators) expect(osc.stoppedAt).toBe(0.5)
    expect(ctx.bufferSources[0].stoppedAt).toBe(0.5)
    expect(ctx.panners.every((p) => p.disconnected)).toBe(true)
  })
})
