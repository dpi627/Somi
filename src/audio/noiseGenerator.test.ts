import { describe, expect, it, vi } from 'vitest'
import { FakeAudioContext, type FakeGainNode } from '../test/fakes/fakeAudioContext'
import { createBrownNoiseBuffer, createPinkNoiseBuffer } from './noiseGenerator'
import { WebAudioSoundEngine } from './webAudioSoundEngine'

function getMasterBusNodes(fakeCtx: FakeAudioContext) {
  const compressor = fakeCtx.compressors[0]
  const sleepFadeGain = compressor.connectedTo[0] as FakeGainNode
  const masterGain = sleepFadeGain.connectedTo[0] as FakeGainNode
  return { compressor, sleepFadeGain, masterGain }
}

function getMixBus(fakeCtx: FakeAudioContext): FakeGainNode {
  const masterLowpass = fakeCtx.biquadFilters.find((f) =>
    f.connectedTo.some((dest) => fakeCtx.compressors.includes(dest as never)),
  )
  const mixBus = fakeCtx.gainNodes.find((g) => g.connectedTo.includes(masterLowpass!))
  if (!mixBus) {
    throw new Error('Expected mixBus GainNode connected to master lowpass filter')
  }
  return mixBus
}

describe('noiseGenerator buffers', () => {
  it.each([createPinkNoiseBuffer, createBrownNoiseBuffer])(
    'joins the loop with the next filtered sample instead of fading to silence',
    (createBuffer) => {
      const ctx = new FakeAudioContext(8000)
      const random = vi.spyOn(Math, 'random').mockReturnValue(0.55)
      try {
        const data = createBuffer(ctx, 1).getChannelData(0)
        expect(data[0]).toBeGreaterThan(0.1)
        expect(data.at(-1)).toBeCloseTo(data[0], 5)
      } finally {
        random.mockRestore()
      }
    },
  )

  it.each([
    ['pink', createPinkNoiseBuffer],
    ['brown', createBrownNoiseBuffer],
  ])(
    'creates %s noise buffer with finite non-silent samples bounded within [-0.95, 0.95]',
    (_label, createBuffer) => {
      const fakeCtx = new FakeAudioContext(44100)
      const buffer = createBuffer(fakeCtx, 4)

      expect(buffer.numberOfChannels).toBe(1)
      expect(buffer.length).toBe(44100 * 4)

      const channel = buffer.getChannelData(0)
      let min = Infinity
      let max = -Infinity
      let nonFiniteCount = 0
      let outOfBoundsCount = 0

      for (let i = 0; i < channel.length; i += 1) {
        const sample = channel[i]
        if (!Number.isFinite(sample)) {
          nonFiniteCount += 1
          continue
        }
        if (sample < -0.95 || sample > 0.95) {
          outOfBoundsCount += 1
        }
        if (sample < min) min = sample
        if (sample > max) max = sample
      }

      expect(nonFiniteCount).toBe(0)
      expect(outOfBoundsCount).toBe(0)
      expect(max - min).toBeGreaterThan(0.05)
    },
  )
})

describe('WebAudioSoundEngine master volume, mute, and ambient noise ramps', () => {
  it('schedules smooth ramps on masterGain for setMasterVolume and setMuted while preserving volume across mute/unmute', async () => {
    const fakeCtx = new FakeAudioContext()
    const engine = new WebAudioSoundEngine({
      createAudioContext: () => fakeCtx,
    })

    await engine.play('cloud-forest', { fadeInSec: 1.5 })
    fakeCtx.advanceTime(1.5)

    const { masterGain } = getMasterBusNodes(fakeCtx)
    expect(masterGain.gain.value).toBeCloseTo(0.65, 4)

    engine.setMasterVolume(0.85)
    expect(masterGain.gain.events).toContainEqual({ type: 'cancel', time: 1.5 })
    expect(masterGain.gain.events).toContainEqual({ type: 'set', value: 0.65, time: 1.5 })
    expect(masterGain.gain.events).toContainEqual({
      type: 'linearRamp',
      value: 0.85,
      time: 1.55,
    })

    fakeCtx.advanceTime(0.05)
    expect(masterGain.gain.value).toBeCloseTo(0.85, 4)

    engine.setMuted(true)
    expect(masterGain.gain.events).toContainEqual({ type: 'cancel', time: 1.55 })
    expect(masterGain.gain.events).toContainEqual({ type: 'set', value: 0.85, time: 1.55 })
    expect(masterGain.gain.events).toContainEqual({
      type: 'linearRamp',
      value: 0,
      time: 1.6,
    })

    fakeCtx.advanceTime(0.05)
    expect(masterGain.gain.value).toBeCloseTo(0, 4)

    engine.setMuted(false)
    const unmuteRamp = masterGain.gain.events[masterGain.gain.events.length - 1]
    expect(unmuteRamp.type).toBe('linearRamp')
    expect(unmuteRamp.value).toBe(0.85)
    expect(unmuteRamp.time).toBeCloseTo(1.65, 5)

    fakeCtx.advanceTime(0.05)
    expect(masterGain.gain.value).toBeCloseTo(0.85, 4)

    // Out-of-bounds or NaN volume inputs are clamped safely
    engine.setMasterVolume(1.8)
    fakeCtx.advanceTime(0.05)
    expect(masterGain.gain.value).toBeCloseTo(1, 4)

    engine.setMasterVolume(Number.NaN)
    fakeCtx.advanceTime(0.05)
    expect(masterGain.gain.value).toBeCloseTo(0, 4)

    engine.dispose()
  })

  it('keeps ambient noise inactive while idle/paused and ramps noiseGain into mixBus when playing', async () => {
    const fakeCtx = new FakeAudioContext()
    const engine = new WebAudioSoundEngine({
      createAudioContext: () => fakeCtx,
    })

    // Configuring noise before play must not start any noise source or create AudioContext
    engine.setNoise('pink', 0.5)
    expect(fakeCtx.bufferSources).toHaveLength(0)

    await engine.play('cloud-forest', { fadeInSec: 1.5 })
    const mixBus = getMixBus(fakeCtx)

    // Noise source now started and routed through noiseGain -> mixBus (scaled by masterGain)
    const noiseGain = fakeCtx.gainNodes.find(
      (g) => g !== mixBus && g.connectedTo.includes(mixBus) && g.gain.events.some((e) => e.type === 'linearRamp'),
    )
    expect(noiseGain).toBeDefined()
    expect(noiseGain!.gain.events).toContainEqual({
      type: 'linearRamp',
      value: 0.5 * 0.35,
      time: 0.15,
    })

    fakeCtx.advanceTime(0.15)
    expect(noiseGain!.gain.value).toBeCloseTo(0.175, 4)

    // Switching to brown noise replaces buffer source and ramps smoothly
    const sourcesBeforeBrown = fakeCtx.bufferSources.length
    engine.setNoise('brown', 0.8)
    expect(fakeCtx.bufferSources.length).toBe(sourcesBeforeBrown + 1)
    expect(noiseGain!.gain.events).toContainEqual({
      type: 'linearRamp',
      value: 0.8 * 0.35,
      time: 0.3,
    })

    fakeCtx.advanceTime(0.15)
    expect(noiseGain!.gain.value).toBeCloseTo(0.28, 4)

    // Turning noise off ramps noiseGain smoothly down to 0
    engine.setNoise('off', 0.8)
    fakeCtx.advanceTime(0.15)
    expect(noiseGain!.gain.value).toBeCloseTo(0, 4)

    // Pausing stops playback; subsequent setNoise while paused must stay inactive
    await engine.pause({ fadeOutSec: 1.5 })
    vi.advanceTimersByTime(1600)
    const sourcesAfterPause = fakeCtx.bufferSources.length
    engine.setNoise('pink', 0.6)
    expect(fakeCtx.bufferSources.length).toBe(sourcesAfterPause)

    engine.dispose()
  })

  it('replaces a stopping noise source if playback resumes before the pause fade-out timer finishes', async () => {
    const fakeCtx = new FakeAudioContext()
    const engine = new WebAudioSoundEngine({
      createAudioContext: () => fakeCtx,
    })

    engine.setNoise('pink', 0.5)
    await engine.play('cloud-forest', { fadeInSec: 1.5 })
    const mixBus = getMixBus(fakeCtx)
    const noiseGain = fakeCtx.gainNodes.find(
      (g) =>
        g !== mixBus &&
        g.connectedTo.includes(mixBus) &&
        fakeCtx.bufferSources.some((s) => s.connectedTo.includes(g)),
    )!
    const firstNoiseSource = fakeCtx.bufferSources.find((s) =>
      s.connectedTo.includes(noiseGain),
    )!
    expect(firstNoiseSource.stoppedAt).toBeNull()

    fakeCtx.advanceTime(1.0)
    await engine.pause({ fadeOutSec: 1.5 })
    expect(firstNoiseSource.stoppedAt).not.toBeNull()

    // Resume after 0.4s (before 1.56s stopTimer runs)
    fakeCtx.advanceTime(0.4)
    await engine.play('cloud-forest', { fadeInSec: 1.5 })

    const activeNoiseSources = fakeCtx.bufferSources.filter(
      (s) => s.connectedTo.includes(noiseGain) && !s.disconnected && s.stoppedAt === null,
    )
    expect(activeNoiseSources).toHaveLength(1)
    expect(activeNoiseSources[0]).not.toBe(firstNoiseSource)

    engine.dispose()
  })
})
