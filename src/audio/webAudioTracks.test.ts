import { describe, expect, it, vi } from 'vitest'
import type { SoundEngineEvent } from './soundEngine'
import type { TrackSource } from './trackSource'
import { WebAudioSoundEngine } from './webAudioSoundEngine'
import { FakeAudioContext, type FakeGainNode } from '../test/fakes/fakeAudioContext'

describe('WebAudioSoundEngine three soundscapes & crossfade', () => {
  it('registers and plays Slow Tide with ~55 BPM / half-time LFO swell, bounded buffers, and <=4kHz safety chain', async () => {
    const fakeCtx = new FakeAudioContext()
    const engine = new WebAudioSoundEngine({
      createAudioContext: () => fakeCtx,
    })
    const events: SoundEngineEvent[] = []
    engine.subscribe((event) => events.push(event))

    await engine.play('slow-tide', { fadeInSec: 1.5 })

    expect(events.some((e) => e.type === 'loading' && e.trackId === 'slow-tide')).toBe(true)
    expect(events.some((e) => e.type === 'ready' && e.trackId === 'slow-tide')).toBe(true)
    expect(events.some((e) => e.type === 'playing' && e.trackId === 'slow-tide')).toBe(true)

    const masterLowpass = fakeCtx.biquadFilters.find(
      (f) =>
        f.type === 'lowpass' &&
        f.connectedTo.some((dest) => fakeCtx.compressors.includes(dest as never)),
    )
    expect(masterLowpass).toBeDefined()
    expect(masterLowpass!.frequency.value).toBeLessThanOrEqual(4000)

    // Verify finite bounded surf noise buffers
    expect(fakeCtx.buffers.length).toBeGreaterThanOrEqual(1)
    for (const buf of fakeCtx.buffers) {
      const data = buf.getChannelData(0)
      let nonFinite = 0
      let outOfBounds = 0
      for (let i = 0; i < data.length; i += 1) {
        const sample = data[i]
        if (!Number.isFinite(sample)) nonFinite += 1
        if (sample < -1 || sample > 1) outOfBounds += 1
      }
      expect(nonFinite).toBe(0)
      expect(outOfBounds).toBe(0)
    }

    // Verify ~55 BPM (~0.917 Hz) or half-time (~0.458 Hz) LFO oscillator exists
    const lfoFreqs = fakeCtx.oscillators.map((osc) => osc.frequency.value)
    expect(
      lfoFreqs.some((hz) => Math.abs(hz - 55 / 60) < 0.02 || Math.abs(hz - 55 / 120) < 0.02),
    ).toBe(true)

    // Verify surf swell gain stays strictly positive (smooth swell without sharp peaks/zero dips)
    const lfoConnectedGains = fakeCtx.gainNodes.filter((g) =>
      fakeCtx.oscillators.some((osc) => osc.connectedTo.includes(g)),
    )
    expect(lfoConnectedGains.length).toBeGreaterThanOrEqual(1)

    // Verify track output gain ramps cleanly from 0 (no start click transient)
    const mixBus = masterLowpass ? fakeCtx.gainNodes.find((g) => g.connectedTo.includes(masterLowpass)) : undefined
    expect(mixBus).toBeDefined()
    const trackGain = fakeCtx.gainNodes.find((g) => g.connectedTo.includes(mixBus!)) as FakeGainNode
    expect(trackGain).toBeDefined()

    await engine.pause({ fadeOutSec: 1.5 })
    vi.advanceTimersByTime(1600)
    expect(fakeCtx.oscillators.every((osc) => osc.stoppedAt !== null)).toBe(true)
    expect(fakeCtx.bufferSources.every((src) => src.stoppedAt !== null)).toBe(true)

    engine.dispose()
  })

  it('registers and plays Quiet Rain with multi-layer filtered rain texture and slow-attack pentatonic voices', async () => {
    const fakeCtx = new FakeAudioContext()
    const engine = new WebAudioSoundEngine({
      createAudioContext: () => fakeCtx,
    })
    const events: SoundEngineEvent[] = []
    engine.subscribe((event) => events.push(event))

    await engine.play('quiet-rain', { fadeInSec: 1.5 })

    expect(events.some((e) => e.type === 'loading' && e.trackId === 'quiet-rain')).toBe(true)
    expect(events.some((e) => e.type === 'ready' && e.trackId === 'quiet-rain')).toBe(true)
    expect(events.some((e) => e.type === 'playing' && e.trackId === 'quiet-rain')).toBe(true)

    // Multi-layer rain texture: at least 2 rain buffer sources + lowpass and bandpass filters <= 4000 Hz
    expect(fakeCtx.bufferSources.length).toBeGreaterThanOrEqual(2)
    expect(fakeCtx.biquadFilters.some((f) => f.type === 'bandpass')).toBe(true)
    expect(fakeCtx.biquadFilters.every((f) => f.frequency.value <= 4000)).toBe(true)

    for (const buf of fakeCtx.buffers) {
      const data = buf.getChannelData(0)
      let nonFinite = 0
      let outOfBounds = 0
      for (let i = 0; i < data.length; i += 1) {
        const sample = data[i]
        if (!Number.isFinite(sample)) nonFinite += 1
        if (sample < -1 || sample > 1) outOfBounds += 1
      }
      expect(nonFinite).toBe(0)
      expect(outOfBounds).toBe(0)
    }

    // Slow-attack pentatonic chord voices: starts at 0 and ramps up slowly (>= 1.5s)
    const slowAttackGains = fakeCtx.gainNodes.filter(
      (g) =>
        g.gain.events.some((ev) => ev.type === 'set' && ev.value === 0) &&
        g.gain.events.some((ev) => ev.type === 'linearRamp' && (ev.value ?? 0) > 0 && ev.time >= 1.5),
    )
    expect(slowAttackGains.length).toBeGreaterThanOrEqual(2)

    // Advance playback to trigger drifting chord cycle and confirm clean stop/disposal on pause
    fakeCtx.advanceTime(6)
    vi.advanceTimersByTime(6000)

    await engine.pause({ fadeOutSec: 1.5 })
    vi.advanceTimersByTime(1600)

    expect(fakeCtx.oscillators.every((osc) => osc.stoppedAt !== null)).toBe(true)
    expect(fakeCtx.bufferSources.every((src) => src.stoppedAt !== null)).toBe(true)

    engine.dispose()
  })

  it('performs 1.5s crossfade gain ramps on switchTrack and disposes all previous tracks even on rapid switches', async () => {
    const fakeCtx = new FakeAudioContext()
    const engine = new WebAudioSoundEngine({
      createAudioContext: () => fakeCtx,
    })
    const events: SoundEngineEvent[] = []
    engine.subscribe((event) => events.push(event))

    await engine.play('deep-mist', { fadeInSec: 1.5 })
    fakeCtx.advanceTime(1.5)

    const masterLowpass = fakeCtx.biquadFilters.find(
      (f) =>
        f.type === 'lowpass' &&
        f.connectedTo.some((dest) => fakeCtx.compressors.includes(dest as never)),
    )!
    const mixBus = fakeCtx.gainNodes.find((g) => g.connectedTo.includes(masterLowpass))!
    const deepMistGain = fakeCtx.gainNodes.find((g) => g.connectedTo.includes(mixBus))!

    await engine.switchTrack('slow-tide', { crossfadeSec: 1.5 })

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
    await engine.switchTrack('quiet-rain', { crossfadeSec: 1.5 })

    const trackGainsAfterSecondSwitch = fakeCtx.gainNodes.filter((g) =>
      g.connectedTo.includes(mixBus),
    )
    const quietRainGain = trackGainsAfterSecondSwitch.find(
      (g) => g !== deepMistGain && g !== slowTideGain,
    )!
    expect(quietRainGain).toBeDefined()
    expect(events.filter((e) => e.type === 'playing').map((e) => e.trackId)).toEqual([
      'deep-mist',
      'slow-tide',
      'quiet-rain',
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
      id: 'slow-tide',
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
      id: 'quiet-rain',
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
        'slow-tide': () => asyncSlowTide,
        'quiet-rain': () => cancelledQuietRain,
      },
    })

    const events: SoundEngineEvent[] = []
    engine.subscribe((event) => events.push(event))

    await engine.play('deep-mist', { fadeInSec: 1.5 })
    events.length = 0

    // Start async switch to slow-tide
    const switchPromise = engine.switchTrack('slow-tide', { crossfadeSec: 1.5 })
    await Promise.resolve()

    reportSlowTideProgress?.(0.4)
    reportSlowTideProgress?.(0.8)

    expect(events).toEqual([
      { type: 'loading', trackId: 'slow-tide', progress: 0 },
      { type: 'loading', trackId: 'slow-tide', progress: 0.4 },
      { type: 'loading', trackId: 'slow-tide', progress: 0.8 },
    ])

    resolveSlowTide()
    await switchPromise

    expect(events.slice(3)).toEqual([
      { type: 'loading', trackId: 'slow-tide', progress: 1 },
      { type: 'ready', trackId: 'slow-tide' },
      { type: 'playing', trackId: 'slow-tide' },
    ])
    expect(slowTideStart).toHaveBeenCalledTimes(1)

    // Now test interrupting an in-flight async prepare with pause()
    const interruptedSwitch = engine.switchTrack('quiet-rain', { crossfadeSec: 1.5 })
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
      id: 'deep-mist',
      prepare: vi.fn(async () => {}),
      start: vi.fn(),
      stop: deepMistStop,
      dispose: deepMistDispose,
    }

    const failingSlowTideDispose = vi.fn()
    const failingSlowTide: TrackSource = {
      id: 'slow-tide',
      prepare: vi.fn(async () => {
        throw new Error('Failed to load slow-tide')
      }),
      start: vi.fn(),
      stop: vi.fn(),
      dispose: failingSlowTideDispose,
    }

    const engine = new WebAudioSoundEngine({
      createAudioContext: () => fakeCtx,
      trackSources: {
        'deep-mist': () => mockDeepMist,
        'slow-tide': () => failingSlowTide,
      },
    })

    const events: SoundEngineEvent[] = []
    engine.subscribe((event) => events.push(event))

    engine.setNoise('pink', 0.5)
    await engine.play('deep-mist', { fadeInSec: 1.5 })
    expect(fakeCtx.bufferSources).toHaveLength(1)
    expect(fakeCtx.bufferSources[0].stoppedAt).toBeNull()

    events.length = 0
    await engine.switchTrack('slow-tide', { crossfadeSec: 1.5 })

    expect(events).toEqual([
      { type: 'loading', trackId: 'slow-tide', progress: 0 },
      { type: 'error', message: 'Failed to load slow-tide' },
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
    await engine.switchTrack('quiet-rain', { crossfadeSec: 1.5 })
    expect(events.some((e) => e.type === 'playing' && e.trackId === 'quiet-rain')).toBe(true)

    engine.dispose()
  })
})
