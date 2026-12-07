import { describe, expect, it, vi } from 'vitest'
import type { SoundEngineEvent } from './soundEngine'
import type { TrackSource } from './trackSource'
import { WebAudioSoundEngine } from './webAudioSoundEngine'
import { TRACK_IDS } from '../data/tracks'
import { FakeAudioContext, type FakeGainNode } from '../test/fakes/fakeAudioContext'

function masterLowpassOf(fakeCtx: FakeAudioContext) {
  return fakeCtx.biquadFilters.find(
    (f) => f.type === 'lowpass' && f.connectedTo.some((dest) => fakeCtx.compressors.includes(dest as never)),
  )
}

describe('WebAudioSoundEngine five composed sleep records & crossfade', () => {
  it.each(TRACK_IDS)('plays %s as a composed score through a hall over a nature bed, inside the <=4 kHz safety chain', async (trackId) => {
    const fakeCtx = new FakeAudioContext(8000)
    const engine = new WebAudioSoundEngine({ createAudioContext: () => fakeCtx })
    const events: SoundEngineEvent[] = []
    engine.subscribe((event) => events.push(event))

    await engine.play(trackId, { fadeInSec: 1.5 })

    expect(events.some((e) => e.type === 'loading' && e.trackId === trackId)).toBe(true)
    expect(events.some((e) => e.type === 'ready' && e.trackId === trackId)).toBe(true)
    expect(events.some((e) => e.type === 'playing' && e.trackId === trackId)).toBe(true)
    // progress is reported while the felt-piano notes are synthesised
    const progress = events.flatMap((e) => (e.type === 'loading' ? [e.progress] : []))
    expect(progress.at(-1)).toBe(1)

    const masterLowpass = masterLowpassOf(fakeCtx)
    expect(masterLowpass).toBeDefined()
    expect(masterLowpass!.frequency.value).toBeLessThanOrEqual(4000)

    // a dark hall: a convolver with an impulse response, not normalised by the browser
    expect(fakeCtx.convolvers).toHaveLength(1)
    expect(fakeCtx.convolvers[0].buffer).not.toBeNull()
    expect(fakeCtx.convolvers[0].normalize).toBe(false)

    // the first bars are scheduled ahead, in the future, never in the past
    const scheduled = [
      ...fakeCtx.oscillators.filter((o) => o.stoppedAt !== null),
      ...fakeCtx.bufferSources.filter((b) => !b.loop),
    ]
    expect(scheduled.length).toBeGreaterThan(0)
    for (const node of scheduled) expect(node.startedAt).toBeGreaterThanOrEqual(0)

    // the nature bed loops at least one noise layer
    expect(fakeCtx.bufferSources.some((b) => b.loop)).toBe(true)

    // every rendered buffer is finite and inside [-1, 1]
    for (const buf of fakeCtx.buffers) {
      for (let ch = 0; ch < buf.numberOfChannels; ch += 1) {
        const data = buf.getChannelData(ch)
        for (let i = 0; i < data.length; i += 1) {
          const sample = data[i]
          if (!Number.isFinite(sample) || sample < -1 || sample > 1) {
            throw new Error(`buffer sample ${i} out of range: ${sample}`)
          }
        }
      }
    }

    engine.dispose()
  })

  it('swells the Moon Tide bed with the breath: up over 4 s, down over 6 s', async () => {
    const fakeCtx = new FakeAudioContext(8000)
    const engine = new WebAudioSoundEngine({ createAudioContext: () => fakeCtx })

    await engine.play('moon-tide', { fadeInSec: 1.5 })

    const tideGain = fakeCtx.gainNodes.find((g) => {
      const ramps = g.gain.events.filter((e) => e.type === 'linearRamp')
      return ramps.length >= 2 && ramps.some((e) => (e.value ?? 0) > 0.5)
    })
    expect(tideGain).toBeDefined()
    const sets = tideGain!.gain.events.filter((e) => e.type === 'set')
    const ramps = tideGain!.gain.events.filter((e) => e.type === 'linearRamp')
    const cycleStart = sets.at(-1)!.time
    expect(ramps.some((e) => Math.abs(e.time - (cycleStart + 4)) < 1e-6)).toBe(true)
    expect(ramps.some((e) => Math.abs(e.time - (cycleStart + 10)) < 1e-6)).toBe(true)

    engine.dispose()
  })

  it('keeps the sleep arc session across a record switch and passes the arc length to the new track', async () => {
    const fakeCtx = new FakeAudioContext()
    const starts: Array<{ id: string; options: unknown }> = []
    const stub = (id: 'cloud-forest' | 'moon-tide'): TrackSource => ({
      id,
      prepare: async () => {},
      start: (_ctx, _dest, options) => {
        starts.push({ id, options })
      },
      stop: vi.fn(),
      dispose: vi.fn(),
      setArcLength: vi.fn(),
    })
    const engine = new WebAudioSoundEngine({
      createAudioContext: () => fakeCtx,
      trackSources: { 'cloud-forest': () => stub('cloud-forest'), 'moon-tide': () => stub('moon-tide') },
    })

    engine.setSleepArcLength(1740)
    await engine.play('cloud-forest')
    fakeCtx.advanceTime(90)
    await engine.switchTrack('moon-tide')

    expect(starts).toEqual([
      { id: 'cloud-forest', options: { sessionStartedAt: 0, arcLengthSec: 1740 } },
      { id: 'moon-tide', options: { sessionStartedAt: 0, arcLengthSec: 1740 } },
    ])

    engine.dispose()
  })

  it('performs 1.5s crossfade gain ramps on switchTrack and disposes all previous tracks even on rapid switches', async () => {
    // three real tracks are synthesised here; the low rate keeps it inside the default timeout (ramps are rate-independent)
    const fakeCtx = new FakeAudioContext(8000)
    const engine = new WebAudioSoundEngine({
      createAudioContext: () => fakeCtx,
    })
    const events: SoundEngineEvent[] = []
    engine.subscribe((event) => events.push(event))

    await engine.play('cloud-forest', { fadeInSec: 1.5 })
    fakeCtx.advanceTime(1.5)

    const masterLowpass = fakeCtx.biquadFilters.find(
      (f) =>
        f.type === 'lowpass' &&
        f.connectedTo.some((dest) => fakeCtx.compressors.includes(dest as never)),
    )!
    const mixBus = fakeCtx.gainNodes.find((g) => g.connectedTo.includes(masterLowpass))!
    const deepMistGain = fakeCtx.gainNodes.find((g) => g.connectedTo.includes(mixBus))!

    await engine.switchTrack('moon-tide', { crossfadeSec: 1.5 })

    const trackGainsAfterFirstSwitch = fakeCtx.gainNodes.filter((g) =>
      g.connectedTo.includes(mixBus),
    )
    const slowTideGain = trackGainsAfterFirstSwitch.find((g) => g !== deepMistGain)!
    expect(slowTideGain).toBeDefined()

    // Old track ramps down 1 -> 0 over 1.5s (1.5 -> 3.0)
    expect(deepMistGain.gain.events).toContainEqual({ type: 'cancel', time: 1.5 })
    expect(deepMistGain.gain.events).toContainEqual({ type: 'set', value: 1, time: 1.5 })
    expect(deepMistGain.gain.events).toContainEqual({ type: 'linearRamp', value: 0, time: 3.0 })

    // New track ramps up 0 -> 1 over 1.5s (1.5 -> 3.0)
    expect(slowTideGain.gain.events).toContainEqual({ type: 'cancel', time: 1.5 })
    expect(slowTideGain.gain.events).toContainEqual({ type: 'set', value: 0, time: 1.5 })
    expect(slowTideGain.gain.events).toContainEqual({ type: 'linearRamp', value: 1, time: 3.0 })

    // Rapid second switch 200ms later before first crossfade completes
    fakeCtx.advanceTime(0.2)
    vi.advanceTimersByTime(200)
    await engine.switchTrack('bamboo-rain', { crossfadeSec: 1.5 })

    const trackGainsAfterSecondSwitch = fakeCtx.gainNodes.filter((g) =>
      g.connectedTo.includes(mixBus),
    )
    const quietRainGain = trackGainsAfterSecondSwitch.find(
      (g) => g !== deepMistGain && g !== slowTideGain,
    )!
    expect(quietRainGain).toBeDefined()
    expect(events.filter((e) => e.type === 'playing').map((e) => e.trackId)).toEqual([
      'cloud-forest',
      'moon-tide',
      'bamboo-rain',
    ])

    // Advance past crossfade disposal window: both previous tracks must be disposed
    fakeCtx.advanceTime(1.7)
    vi.advanceTimersByTime(1700)

    expect(deepMistGain.disconnected).toBe(true)
    expect(slowTideGain.disconnected).toBe(true)
    expect(quietRainGain.disconnected).toBe(false)

    engine.dispose()
  })

  it('emits loading progress, ready, and playing for async TrackSource.prepare and disposes cancelled loads', async () => {
    const fakeCtx = new FakeAudioContext()
    let resolveSlowTide!: () => void
    let reportSlowTideProgress: ((progress: number) => void) | undefined
    const slowTideStart = vi.fn()
    const slowTideDispose = vi.fn()

    const asyncSlowTide: TrackSource = {
      id: 'moon-tide',
      prepare: (_ctx, onProgress) => {
        reportSlowTideProgress = onProgress
        return new Promise<void>((resolve) => {
          resolveSlowTide = () => {
            onProgress?.(1)
            resolve()
          }
        })
      },
      start: slowTideStart,
      stop: vi.fn(),
      dispose: slowTideDispose,
    }

    let resolveCancelled!: () => void
    const cancelledStart = vi.fn()
    const cancelledDispose = vi.fn()

    const cancelledQuietRain: TrackSource = {
      id: 'bamboo-rain',
      prepare: () =>
        new Promise<void>((resolve) => {
          resolveCancelled = resolve
        }),
      start: cancelledStart,
      stop: vi.fn(),
      dispose: cancelledDispose,
    }

    const engine = new WebAudioSoundEngine({
      createAudioContext: () => fakeCtx,
      trackSources: {
        'moon-tide': () => asyncSlowTide,
        'bamboo-rain': () => cancelledQuietRain,
      },
    })

    const events: SoundEngineEvent[] = []
    engine.subscribe((event) => events.push(event))

    await engine.play('cloud-forest', { fadeInSec: 1.5 })
    events.length = 0

    // Start async switch to slow-tide
    const switchPromise = engine.switchTrack('moon-tide', { crossfadeSec: 1.5 })
    await Promise.resolve()

    reportSlowTideProgress?.(0.4)
    reportSlowTideProgress?.(0.8)

    expect(events).toEqual([
      { type: 'loading', trackId: 'moon-tide', progress: 0 },
      { type: 'loading', trackId: 'moon-tide', progress: 0.4 },
      { type: 'loading', trackId: 'moon-tide', progress: 0.8 },
    ])

    resolveSlowTide()
    await switchPromise

    expect(events.slice(3)).toEqual([
      { type: 'loading', trackId: 'moon-tide', progress: 1 },
      { type: 'ready', trackId: 'moon-tide' },
      { type: 'playing', trackId: 'moon-tide' },
    ])
    expect(slowTideStart).toHaveBeenCalledTimes(1)

    // Now test interrupting an in-flight async prepare with pause()
    const interruptedSwitch = engine.switchTrack('bamboo-rain', { crossfadeSec: 1.5 })
    await Promise.resolve()
    await engine.pause({ fadeOutSec: 1.5 })
    resolveCancelled()
    await interruptedSwitch

    expect(cancelledStart).not.toHaveBeenCalled()
    expect(cancelledDispose).toHaveBeenCalledTimes(1)

    engine.dispose()
  })

  it('stops and disposes previous track and noise source and resets playing state if switchTrack prepare rejects', async () => {
    const fakeCtx = new FakeAudioContext()
    const deepMistStop = vi.fn()
    const deepMistDispose = vi.fn()

    const mockDeepMist: TrackSource = {
      id: 'cloud-forest',
      prepare: vi.fn(async () => {}),
      start: vi.fn(),
      stop: deepMistStop,
      dispose: deepMistDispose,
    }

    const failingSlowTideDispose = vi.fn()
    const failingSlowTide: TrackSource = {
      id: 'moon-tide',
      prepare: vi.fn(async () => {
        throw new Error('Failed to load moon-tide')
      }),
      start: vi.fn(),
      stop: vi.fn(),
      dispose: failingSlowTideDispose,
    }

    const engine = new WebAudioSoundEngine({
      createAudioContext: () => fakeCtx,
      trackSources: {
        'cloud-forest': () => mockDeepMist,
        'moon-tide': () => failingSlowTide,
      },
    })

    const events: SoundEngineEvent[] = []
    engine.subscribe((event) => events.push(event))

    engine.setNoise('pink', 0.5)
    await engine.play('cloud-forest', { fadeInSec: 1.5 })
    expect(fakeCtx.bufferSources).toHaveLength(1)
    expect(fakeCtx.bufferSources[0].stoppedAt).toBeNull()

    events.length = 0
    await engine.switchTrack('moon-tide', { crossfadeSec: 1.5 })

    expect(events).toEqual([
      { type: 'loading', trackId: 'moon-tide', progress: 0 },
      { type: 'error', message: 'Failed to load moon-tide' },
    ])
    expect(deepMistStop).toHaveBeenCalledTimes(1)
    expect(deepMistDispose).toHaveBeenCalledTimes(1)
    expect(failingSlowTideDispose).toHaveBeenCalledTimes(1)
    expect(fakeCtx.bufferSources[0].stoppedAt).not.toBeNull()

    // Master gain must be silenced and next switchTrack must enter fresh play() instead of crossfading
    const sleepFadeGain = fakeCtx.compressors[0].connectedTo[0] as FakeGainNode
    const masterGain = sleepFadeGain.connectedTo[0] as FakeGainNode
    expect(masterGain.gain.value).toBe(0)

    events.length = 0
    await engine.switchTrack('bamboo-rain', { crossfadeSec: 1.5 })
    expect(events.some((e) => e.type === 'playing' && e.trackId === 'bamboo-rain')).toBe(true)

    engine.dispose()
  })
})
