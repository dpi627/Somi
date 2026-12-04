import { describe, expect, it } from 'vitest'
import { FakeAudioContext } from '../../test/fakes/fakeAudioContext'
import { BROKEN_CHORD, pianoPitches, type Score } from './score'
import { HIDDEN_LOOKAHEAD_SEC, ScoreScheduler, TICK_MS, VISIBLE_LOOKAHEAD_SEC } from './scoreScheduler'
import { arcAt, type ArcState } from './sleepArc'
import { vi } from 'vitest'

const SCORE: Score = {
  bpm: 60,
  beatsPerBar: 4,
  leftHand: BROKEN_CHORD,
  leftVoice: 'harp',
  melodyVoice: 'bell',
  seed: 9,
  bars: Array.from({ length: 16 }, (_, i) => ({
    chord: [36 + (i % 4), 43, 48, 52],
    melody: [[0.5, 64], [2, 67]] as const,
  })),
}

function setup(arc: (t: number) => ArcState = () => arcAt(0, null), hidden = false) {
  const ctx = new FakeAudioContext(8000)
  const dest = ctx.createGain()
  const bars: number[] = []
  const scheduler = new ScoreScheduler({
    ctx,
    dest,
    score: SCORE,
    getArc: arc,
    onBar: (t) => bars.push(t),
    isHidden: () => hidden,
  })
  return { ctx, scheduler, bars }
}

describe('ScoreScheduler', () => {
  it('schedules only the bars that start inside the visible look-ahead window, and every note in the future', () => {
    const { ctx, scheduler, bars } = setup()
    scheduler.start(0.15)
    expect(bars).toEqual([0.15])
    const starts = ctx.oscillators.map((o) => o.startedAt ?? -1)
    expect(starts.length).toBeGreaterThan(0)
    for (const t of starts) {
      expect(t).toBeGreaterThanOrEqual(0)
      expect(t).toBeLessThan(0.15 + 4.2) // inside the first bar (plus humanisation)
    }
    expect(VISIBLE_LOOKAHEAD_SEC).toBeLessThan(4)
    scheduler.dispose()
  })

  it('schedules far ahead while the page is hidden, so throttled timers do not starve the music', () => {
    const { scheduler, bars } = setup(undefined, true)
    scheduler.start(0)
    expect(bars.length).toBe(Math.ceil(HIDDEN_LOOKAHEAD_SEC / 4))
    scheduler.dispose()
  })

  it('advances bar by bar on its timer and slows down with the arc tempo', () => {
    const { ctx, scheduler, bars } = setup(() => ({ ...arcAt(0, null), tempo: 0.5 }))
    scheduler.start(0)
    ctx.advanceTime(7.9)
    vi.advanceTimersByTime(TICK_MS)
    expect(bars).toEqual([0, 8]) // 4 beats at 30 bpm = 8 s
    scheduler.dispose()
  })

  it('plays fewer melody notes deep into the arc', () => {
    const count = (arc: ArcState) => {
      const { ctx, scheduler } = setup(() => arc, true)
      scheduler.start(0)
      const bells = ctx.oscillators.filter((o) => o.frequency.value > 300).length
      scheduler.dispose()
      return bells
    }
    expect(count(arcAt(1e9, 600))).toBeLessThan(count(arcAt(0, 600)))
  })

  it('stops every scheduled note, including ones that have not started yet', () => {
    const { ctx, scheduler } = setup(undefined, true)
    scheduler.start(0)
    scheduler.stop(1)
    for (const osc of ctx.oscillators) expect(osc.stoppedAt).not.toBeNull()
    expect(ctx.oscillators.every((o) => (o.stoppedAt ?? 99) <= Math.max(1, o.startedAt ?? 0) + 4)).toBe(true)
    scheduler.dispose()
    expect(scheduler.liveCount).toBe(0)
  })

  it('lists the piano pitches it needs synthesised', () => {
    expect(pianoPitches({ ...SCORE, leftVoice: 'piano', melodyVoice: 'harp' })).toEqual([36, 37, 38, 39, 43, 48, 52])
    expect(pianoPitches(SCORE)).toEqual([])
  })
})
