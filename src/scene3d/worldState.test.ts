import { describe, expect, it } from 'vitest'
import { turnDirection } from './useSpreadTurn'
import { deriveWorldState, type WorldInputs } from './worldState'

const inputs = (over: Partial<WorldInputs> = {}): WorldInputs => ({
  status: 'idle',
  reducedMotion: false,
  pageHidden: false,
  cover: { phase: 'gone', stir: null, pressed: false },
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

  it('hovers the arm short of the record while the notes are prepared', () => {
    expect(deriveWorldState(inputs({ status: 'loading', loadingProgress: 1 })).turntable.armDeg).toBeCloseTo(35 * 0.85)
  })

  it('puts the lamp out in Zen and keeps the music state', () => {
    const state = deriveWorldState(inputs({ status: 'zen' }))
    expect(state.lamp.on).toBe(false)
    expect(state.turntable.spinning).toBe(true)
  })

  it('leaves a burnt-out coil once the countdown has ended, though the timer has reset', () => {
    const state = deriveWorldState(inputs({ status: 'completed', remainingSeconds: null }))
    expect(state.coil).toMatchObject({ burnFraction: 1, lit: false })
  })

  it('never lights a coil without a countdown: unlimited listening has no ember', () => {
    const state = deriveWorldState(inputs({ status: 'playing', timerMinutes: null }))
    expect(state.coil).toMatchObject({ unlimited: true, lit: false, burnFraction: 0 })
  })

  it('keeps the fan still when the noise bed is off, even while playing', () => {
    expect(deriveWorldState(inputs({ status: 'playing', noiseType: 'off' })).fan.running).toBe(false)
  })

  it('freezes the world while the page is hidden', () => {
    expect(deriveWorldState(inputs({ pageHidden: true })).motion).toBe('still')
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
