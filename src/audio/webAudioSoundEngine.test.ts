import { describe, expect, it, vi } from 'vitest'
import type { SoundEngineEvent } from './soundEngine'
import { FakeAudioContext, type FakeGainNode } from '../test/fakes/fakeAudioContext'
import { WebAudioSoundEngine } from './webAudioSoundEngine'

describe('WebAudioSoundEngine acoustic safety', () => {
  it('allows cancellation while a suspended device is still resuming', async () => {
    const ctx = new FakeAudioContext()
    let resume!: () => void
    vi.spyOn(ctx, 'resume').mockImplementation(() => new Promise<void>(resolve => { resume = resolve }))
    const engine = new WebAudioSoundEngine({ createAudioContext: () => ctx })
    const events: SoundEngineEvent[] = []
    engine.subscribe(event => events.push(event))
    const starting = engine.play('cloud-forest')
    expect(events).toEqual([{ type: 'loading', trackId: 'cloud-forest', progress: 0 }])
    await engine.pause()
    resume()
    await starting
    expect(events.map(event => event.type)).toEqual(['loading', 'paused'])
    engine.dispose()
  })

  it('only starts the newly selected work track after a delayed device resume', async () => {
    const ctx = new FakeAudioContext()
    let resume!: () => void
    const waiting = new Promise<void>(resolve => { resume = resolve })
    vi.spyOn(ctx, 'resume').mockReturnValue(waiting)
    const engine = new WebAudioSoundEngine({ createAudioContext: () => ctx })
    const events: SoundEngineEvent[] = []
    engine.subscribe(event => events.push(event))
    const sleep = engine.play('cloud-forest')
    const work = engine.switchTrack('bamboo-rain', { mode: 'focus' })
    resume()
    await Promise.all([sleep, work])
    expect(events.filter(event => event.type === 'playing')).toEqual([{ type: 'playing', trackId: 'bamboo-rain' }])
    expect(ctx.oscillators).toHaveLength(0)
    engine.dispose()
  })

  it('routes master bus through <= 4000 Hz lowpass and compressor limiter before master gain and destination', async () => {
    const fakeCtx = new FakeAudioContext()
    const engine = new WebAudioSoundEngine({
      createAudioContext: () => fakeCtx,
    })

    await engine.play('cloud-forest', { fadeInSec: 1.5 })

    expect(fakeCtx.resumeCount).toBe(1)

    const lowpassFilters = fakeCtx.biquadFilters.filter((f) => f.type === 'lowpass')
    expect(lowpassFilters.length).toBeGreaterThanOrEqual(1)

    // Master lowpass filter must be <= 4000 Hz and connect into the compressor limiter
    const masterLowpass = lowpassFilters.find((f) =>
      f.connectedTo.some((dest) => fakeCtx.compressors.includes(dest as never)),
    )
    expect(masterLowpass).toBeDefined()
    expect(masterLowpass!.frequency.value).toBeLessThanOrEqual(4000)

    const compressor = fakeCtx.compressors[0]
    expect(compressor).toBeDefined()
    expect(compressor.connectedTo.length).toBe(1)

    // Compressor -> sleepFadeGain -> masterGain -> destination
    const sleepFadeGain = compressor.connectedTo[0] as FakeGainNode
    expect(fakeCtx.gainNodes).toContain(sleepFadeGain)
    const masterGain = sleepFadeGain.connectedTo[0] as FakeGainNode
    expect(fakeCtx.gainNodes).toContain(masterGain)
    expect(masterGain.connectedTo).toContain(fakeCtx.destination)

    engine.dispose()
  })

  it('schedules 1.5s fade-in and 1.5s fade-out using cancelScheduledValues + setValueAtTime without cancelAndHoldAtTime', async () => {
    const fakeCtx = new FakeAudioContext()
    const engine = new WebAudioSoundEngine({
      createAudioContext: () => fakeCtx,
    })
    const events: SoundEngineEvent[] = []
    engine.subscribe((event) => events.push(event))

    await engine.play('cloud-forest', { fadeInSec: 1.5 })

    const compressor = fakeCtx.compressors[0]
    const sleepFadeGain = compressor.connectedTo[0] as FakeGainNode
    const masterGain = sleepFadeGain.connectedTo[0] as FakeGainNode

    expect('cancelAndHoldAtTime' in masterGain.gain).toBe(false)
    expect(masterGain.gain.events).toContainEqual({ type: 'cancel', time: 0 })
    expect(masterGain.gain.events).toContainEqual({ type: 'set', value: 0, time: 0 })
    expect(masterGain.gain.events).toContainEqual({
      type: 'linearRamp',
      value: 0.65,
      time: 1.5,
    })
    expect(events.some((e) => e.type === 'playing' && e.trackId === 'cloud-forest')).toBe(true)

    fakeCtx.advanceTime(1.5)
    expect(masterGain.gain.value).toBeCloseTo(0.65, 4)

    await engine.pause({ fadeOutSec: 1.5 })

    expect(masterGain.gain.events).toContainEqual({ type: 'cancel', time: 1.5 })
    expect(masterGain.gain.events).toContainEqual({ type: 'set', value: 0.65, time: 1.5 })
    expect(masterGain.gain.events).toContainEqual({ type: 'linearRamp', value: 0, time: 3.0 })
    expect(events.some((e) => e.type === 'paused')).toBe(true)

    fakeCtx.advanceTime(1.5)
    expect(masterGain.gain.value).toBeCloseTo(0, 4)

    vi.advanceTimersByTime(1600)
    expect(fakeCtx.oscillators.every((osc) => osc.stoppedAt !== null)).toBe(true)
    expect(fakeCtx.bufferSources.every((src) => src.stoppedAt !== null)).toBe(true)

    engine.dispose()
  })

  it('produces finite, bounded noise buffer samples for Cloud Forest', async () => {
    const fakeCtx = new FakeAudioContext()
    const engine = new WebAudioSoundEngine({
      createAudioContext: () => fakeCtx,
    })

    await engine.play('cloud-forest')

    expect(fakeCtx.buffers.length).toBeGreaterThanOrEqual(1)
    for (const buf of fakeCtx.buffers) {
      const channel = buf.getChannelData(0)
      let nonFiniteCount = 0
      let outOfBoundsCount = 0
      for (let i = 0; i < channel.length; i += 1) {
        const sample = channel[i]
        if (!Number.isFinite(sample)) nonFiniteCount += 1
        if (sample < -1 || sample > 1) outOfBoundsCount += 1
      }
      expect(nonFiniteCount).toBe(0)
      expect(outOfBoundsCount).toBe(0)
    }

    engine.dispose()
  })
})
