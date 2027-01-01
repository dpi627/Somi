import { describe, expect, it, vi } from 'vitest'
import { FOCUS_TRACKS, TRACK_IDS, trackFor, tracksFor } from '../data/tracks'
import { FakeAudioContext, type FakeGainNode } from '../test/fakes/fakeAudioContext'
import { TICK_MS } from './music/scoreScheduler'
import { WebAudioSoundEngine } from './webAudioSoundEngine'

describe('Work album', () => {
  it('pairs every habitat with its own work record, retaining its bookmark', () => {
    expect(tracksFor('focus')).toBe(FOCUS_TRACKS)
    expect(FOCUS_TRACKS.map((track) => track.id)).toEqual(TRACK_IDS)
    for (const id of TRACK_IDS) {
      const work = trackFor(id, 'focus')
      const sleep = trackFor(id, 'sleep')
      expect(work.mode).toBe('focus')
      expect(work.habitat).toBe(sleep.habitat)
      expect(work.title).not.toBe(sleep.title)
    }
  })

  it.each(TRACK_IDS)('plays the intended instruments for %s and tears down every source', async (id) => {
    const ctx = new FakeAudioContext(8000)
    const engine = new WebAudioSoundEngine({ createAudioContext: () => ctx })
    const listener = vi.fn()
    engine.subscribe(listener)
    await engine.play(id, { mode: 'focus' })
    expect(listener).toHaveBeenCalledWith({ type: 'playing', trackId: id })
    expect(ctx.bufferSources.some((s) => s.loop)).toBe(true)
    const waves = ctx.oscillators.map((osc) => osc.type)
    switch (id) {
      case 'cloud-forest':
        expect(waves).toContain('square')
        break
      case 'firefly-creek':
        expect(ctx.bufferSources.some((s) => !s.loop)).toBe(true)
        expect(ctx.oscillators.some((osc) => osc.frequency.events.some((e) => e.type === 'exponentialRamp'))).toBe(true)
        break
      case 'moon-tide':
        expect(waves).toContain('sawtooth')
        break
      case 'bamboo-rain':
        expect(waves).toHaveLength(0)
        expect(ctx.bufferSources.every((s) => s.loop)).toBe(true)
        expect(ctx.convolvers).toHaveLength(0)
        break
      case 'starry-paddies':
        expect(waves).toContain('triangle')
        break
    }
    engine.dispose()
    for (const node of [...ctx.oscillators, ...ctx.bufferSources]) {
      expect(node.stoppedAt).not.toBeNull()
      expect(node.disconnected).toBe(true)
    }
  })

  it('keeps the bass on the beat across phrases and cycles even past the end of a sleep arc', async () => {
    const ctx = new FakeAudioContext(8000)
    const engine = new WebAudioSoundEngine({ createAudioContext: () => ctx })
    engine.setSleepArcLength(1)
    await engine.play('cloud-forest', { mode: 'focus' })
    const beat = 60 / 108
    for (let i = 0; i < 36 * 4; i++) {
      ctx.advanceTime(beat)
      vi.advanceTimersByTime(TICK_MS)
    }
    const bass = ctx.oscillators.filter((node) => node.type === 'triangle')
    expect(bass).toHaveLength(37 * 8)
    bass.forEach((node, i) => expect(node.startedAt).toBeCloseTo(bass[0].startedAt! + i * beat / 2))
    engine.dispose()
  })

  it('crossfades between albums on the same page, preserving the timer fade and cancelling stale loads', async () => {
    const ctx = new FakeAudioContext(8000)
    const engine = new WebAudioSoundEngine({ createAudioContext: () => ctx })
    await engine.play('bamboo-rain')
    engine.scheduleSleepFadeOut(60)
    const fade = ctx.compressors[0].connectedTo[0] as FakeGainNode
    const before = [...fade.gain.events]
    const previous = ctx.convolvers[0]
    const stale = engine.switchTrack('cloud-forest', { mode: 'focus' })
    await engine.switchTrack('bamboo-rain', { mode: 'focus' })
    await stale
    expect(ctx.oscillators.some((node) => node.type === 'square')).toBe(false)
    expect(ctx.convolvers).toHaveLength(1)
    expect(previous.disconnected).toBe(false)
    ctx.advanceTime(1.6)
    vi.advanceTimersByTime(1600)
    expect(previous.disconnected).toBe(true)
    expect(fade.gain.events).toEqual(before)
    await engine.switchTrack('bamboo-rain', { mode: 'sleep' })
    expect(ctx.convolvers).toHaveLength(2)
    engine.dispose()
  })
})
