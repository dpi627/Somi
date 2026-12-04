import { describe, expect, it } from 'vitest'
import { FakeAudioContext, type FakeGainNode } from '../test/fakes/fakeAudioContext'
import { WebAudioSoundEngine } from './webAudioSoundEngine'

describe('WebAudioSoundEngine sleep fade-out', () => {
  it('schedules an exponential ramp to 0.0001 on sleepFadeGain when scheduleSleepFadeOut(60) is called', async () => {
    const fakeCtx = new FakeAudioContext()
    const engine = new WebAudioSoundEngine({
      createAudioContext: () => fakeCtx,
    })

    await engine.play('cloud-forest', { fadeInSec: 1.5 })
    fakeCtx.advanceTime(1.5)

    const compressor = fakeCtx.compressors[0]
    const sleepFadeGain = compressor.connectedTo[0] as FakeGainNode

    expect('cancelAndHoldAtTime' in sleepFadeGain.gain).toBe(false)

    engine.scheduleSleepFadeOut(60)

    expect(sleepFadeGain.gain.events).toContainEqual({ type: 'cancel', time: 1.5 })
    expect(sleepFadeGain.gain.events).toContainEqual({ type: 'set', value: 1, time: 1.5 })
    expect(sleepFadeGain.gain.events).toContainEqual({
      type: 'exponentialRamp',
      value: 0.0001,
      time: 61.5,
    })

    fakeCtx.advanceTime(30)
    expect(sleepFadeGain.gain.value).toBeCloseTo(0.01, 4)

    fakeCtx.advanceTime(30)
    expect(sleepFadeGain.gain.value).toBeCloseTo(0.0001, 5)

    engine.dispose()
  })

  it('cancels scheduled exponential fade and ramps smoothly back to 1 without cancelAndHoldAtTime', async () => {
    const fakeCtx = new FakeAudioContext()
    const engine = new WebAudioSoundEngine({
      createAudioContext: () => fakeCtx,
    })

    await engine.play('cloud-forest', { fadeInSec: 1.5 })
    fakeCtx.advanceTime(1.5)

    const compressor = fakeCtx.compressors[0]
    const sleepFadeGain = compressor.connectedTo[0] as FakeGainNode

    engine.scheduleSleepFadeOut(60)
    fakeCtx.advanceTime(30)
    expect(sleepFadeGain.gain.value).toBeCloseTo(0.01, 4)

    engine.cancelSleepFadeOut()

    expect('cancelAndHoldAtTime' in sleepFadeGain.gain).toBe(false)
    expect(sleepFadeGain.gain.events).toContainEqual({ type: 'cancel', time: 31.5 })
    expect(sleepFadeGain.gain.events).toContainEqual({ type: 'set', value: 0.01, time: 31.5 })
    expect(sleepFadeGain.gain.events).toContainEqual({
      type: 'linearRamp',
      value: 1,
      time: 32.0,
    })

    fakeCtx.advanceTime(0.5)
    expect(sleepFadeGain.gain.value).toBeCloseTo(1, 4)

    engine.dispose()
  })

  it('safely ignores scheduleSleepFadeOut and cancelSleepFadeOut before playback initializes the audio graph', () => {
    const fakeCtx = new FakeAudioContext()
    const engine = new WebAudioSoundEngine({
      createAudioContext: () => fakeCtx,
    })

    expect(() => engine.scheduleSleepFadeOut(60)).not.toThrow()
    expect(() => engine.cancelSleepFadeOut()).not.toThrow()

    engine.dispose()
  })

  it('holds attenuated sleepFadeGain steady when pausing after canceling fade mid-window', async () => {
    const fakeCtx = new FakeAudioContext()
    const engine = new WebAudioSoundEngine({
      createAudioContext: () => fakeCtx,
    })

    await engine.play('cloud-forest', { fadeInSec: 1.5 })
    fakeCtx.advanceTime(1.5)

    const compressor = fakeCtx.compressors[0]
    const sleepFadeGain = compressor.connectedTo[0] as FakeGainNode

    engine.scheduleSleepFadeOut(60)
    fakeCtx.advanceTime(30)
    expect(sleepFadeGain.gain.value).toBeCloseTo(0.01, 4)

    engine.cancelSleepFadeOut()
    await engine.pause({ fadeOutSec: 1.5 })

    fakeCtx.advanceTime(0.5)
    expect(sleepFadeGain.gain.value).toBeCloseTo(0.01, 4)

    engine.dispose()
  })
})
