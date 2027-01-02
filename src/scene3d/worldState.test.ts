import { describe, expect, it } from 'vitest'
import { turnDirection } from './useSpreadTurn'
import { deriveWorldState, type WorldInputs } from './worldState'

const inputs = (over: Partial<WorldInputs> = {}): WorldInputs => ({
  island: { light: 'day', season: 'spring', mode: 'sleep', friend: 'bunny', crowned: false },
  status: 'idle',
  reducedMotion: false,
  pageHidden: false,
  cover: { phase: 'gone', stirring: false, pressed: false },
  claspLifted: false,
  book: { sceneId: 'cloud-forest', phase: 'standing', turn: 1 },
  reveal: null,
  trackId: 'cloud-forest',
  loadingProgress: 0,
  volume: 0.65,
  muted: false,
  dropReady: false,
  drag: null,
  timerMinutes: 30,
  remainingSeconds: null,
  sleepComputer: false,
  noiseType: 'pink',
  noiseLevel: 0.3,
  panel: 'none',
  ...over,
})

describe('deriveWorldState', () => {
  it('rests everything while idle: the arm on its post, the coil and fan still, the lamp on', () => {
    const state = deriveWorldState(inputs())
    expect(state.turntable).toMatchObject({ armDeg: 0, spinning: false })
    expect(state.coil).toEqual({ burnFraction: 0, lit: false, unlimited: false, sleepComputer: false })
    expect(state.fan.running).toBe(false)
    expect(state.lamp.on).toBe(true)
    expect(state.motion).toBe('live')
  })

  it('plays: the arm down on the record, the record turning, the coil smouldering down the countdown, the fan running', () => {
    const state = deriveWorldState(inputs({ status: 'playing', remainingSeconds: 15 * 60 }))
    expect(state.turntable).toMatchObject({ armDeg: 35, spinning: true })
    expect(state.coil).toMatchObject({ lit: true, burnFraction: 0.5 })
    expect(state.fan).toEqual({ noiseType: 'pink', level: 0.3, running: true })
  })

  it.each([0, 0.5, 1])('hovers the arm without starting the desk while loading at %s', (loadingProgress) => {
    const state = deriveWorldState(inputs({ status: 'loading', loadingProgress }))
    expect(state.turntable.armDeg).toBeCloseTo(35 * 0.85 * loadingProgress)
    expect(state.turntable.spinning).toBe(false)
    expect(state.coil.lit).toBe(false)
    expect(state.fan.running).toBe(false)
    expect(state.lamp.on).toBe(true)
  })

  it('puts the lamp out in Zen and keeps the music state', () => {
    const state = deriveWorldState(inputs({ status: 'zen', remainingSeconds: 450 }))
    expect(state.lamp.on).toBe(false)
    expect(state.turntable).toMatchObject({ armDeg: 35, spinning: true })
    expect(state.coil).toMatchObject({ lit: true, burnFraction: 0.75 })
    expect(state.fan.running).toBe(true)
  })

  it('leaves a burnt-out coil once the countdown has ended, though the timer has reset', () => {
    const state = deriveWorldState(inputs({ status: 'completed', remainingSeconds: null }))
    expect(state.coil).toMatchObject({ burnFraction: 1, lit: false })
    expect(state.turntable).toMatchObject({ armDeg: 0, spinning: false })
    expect(state.fan.running).toBe(false)
    expect(state.lamp.on).toBe(true)
  })

  it('never lights a coil without a countdown: unlimited listening has no ember', () => {
    const state = deriveWorldState(inputs({ status: 'playing', timerMinutes: null }))
    expect(state.coil).toMatchObject({ unlimited: true, lit: false, burnFraction: 0 })
  })

  it('keeps the fan still when the noise bed is off, even while playing', () => {
    expect(deriveWorldState(inputs({ status: 'playing', noiseType: 'off' })).fan.running).toBe(false)
  })

  it('opens the friends\' eyes for the work album until its timer runs out, and never for sleep', () => {
    const island = inputs().island
    for (const status of ['idle', 'loading', 'playing', 'zen', 'completed'] as const) {
      expect(deriveWorldState(inputs({ status })).awake).toBe(false)
      expect(deriveWorldState(inputs({ status, island: { ...island, mode: 'focus' } })).awake).toBe(status !== 'completed')
    }
  })

  it.each(['idle', 'loading', 'playing', 'zen', 'completed'] as const)('keeps %s intact when hiding a reduced-motion desk', (status) => {
    const visible = deriveWorldState(inputs({ status, reducedMotion: true }))
    expect(visible).toMatchObject({ status, motion: 'live', reducedMotion: true })
    expect(deriveWorldState(inputs({ status, reducedMotion: true, pageHidden: true }))).toEqual({ ...visible, motion: 'still' })
  })
})

describe('turnDirection', () => {
  it('turns forward to the next records and back to the previous ones, the short way round the shelf', () => {
    expect(turnDirection('cloud-forest', 'firefly-creek')).toBe(1)
    expect(turnDirection('cloud-forest', 'moon-tide')).toBe(1)
    expect(turnDirection('cloud-forest', 'starry-paddies')).toBe(-1)
    expect(turnDirection('cloud-forest', 'bamboo-rain')).toBe(-1)
    expect(turnDirection('starry-paddies', 'cloud-forest')).toBe(1)
  })
})
