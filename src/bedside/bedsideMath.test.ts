import { describe, expect, it } from 'vitest'
import { KNOB_DRAG_PX, KNOB_SWEEP_DEG, knobAngle, knobValueFromDrag } from '../hooks/useRotaryKnob'
import { coilBurnFraction, formatRemainingTime } from './MosquitoCoil'
import { isOverTarget } from './RecordCrate'
import { fanSpinSeconds } from './RetroFan'
import { ARM_PLAY_DEG, tonearmAngle } from './Turntable'

describe('volume knob', () => {
  it('sweeps 270° from -135° at silence to +135° at full, clamped past the end stops', () => {
    expect(KNOB_SWEEP_DEG).toBe(270)
    expect(knobAngle(0)).toBe(-135)
    expect(knobAngle(0.5)).toBe(0)
    expect(knobAngle(1)).toBe(135)
    expect(knobAngle(-1)).toBe(-135)
    expect(knobAngle(2)).toBe(135)
  })

  it('turns up when dragged up or right and down when dragged down or left, in whole percent', () => {
    const fifth = KNOB_DRAG_PX / 5
    expect(knobValueFromDrag(0.5, 0, -fifth)).toBe(0.7)
    expect(knobValueFromDrag(0.5, fifth, 0)).toBe(0.7)
    expect(knobValueFromDrag(0.5, 0, fifth)).toBe(0.3)
    expect(knobValueFromDrag(0.5, -fifth, 0)).toBe(0.3)
    // up and left cancel out: a diagonal thumb does not lurch the volume
    expect(knobValueFromDrag(0.5, -fifth, -fifth)).toBe(0.5)
    expect(knobValueFromDrag(0.5, 0, -1.3)).toBe(0.51)
    expect(knobValueFromDrag(0.9, 0, -KNOB_DRAG_PX)).toBe(1)
    expect(knobValueFromDrag(0.1, 0, KNOB_DRAG_PX)).toBe(0)
  })
})

describe('mosquito coil', () => {
  it('burns from the outer end to the centre over the countdown, and stays whole when unlimited', () => {
    expect(coilBurnFraction(30, 30 * 60)).toBe(0)
    expect(coilBurnFraction(30, 15 * 60)).toBe(0.5)
    expect(coilBurnFraction(30, 0)).toBe(1)
    expect(coilBurnFraction(30, null)).toBe(0)
    expect(coilBurnFraction(null, 120)).toBe(0)
    // a remaining time longer than the timer (a timer just shortened) never un-burns past whole
    expect(coilBurnFraction(15, 40 * 60)).toBe(0)
    expect(coilBurnFraction(15, -5)).toBe(1)
  })

  it('labels its tag with mm:ss, or ∞ when unlimited', () => {
    expect(formatRemainingTime(30 * 60)).toBe('30:00')
    expect(formatRemainingTime(65.9)).toBe('01:05')
    expect(formatRemainingTime(-3)).toBe('00:00')
    expect(formatRemainingTime(null)).toBe('∞')
  })
})

describe('tonearm', () => {
  it('rests on its post, drifts toward the record while loading, and lands on it while playing', () => {
    expect(tonearmAngle('idle', 0.7)).toBe(0)
    expect(tonearmAngle('completed', 1)).toBe(0)
    expect(tonearmAngle('loading', 0)).toBe(0)
    expect(tonearmAngle('loading', 0.5)).toBeCloseTo(ARM_PLAY_DEG * 0.85 * 0.5)
    // while loading it hovers short of the record, so landing reads as a separate moment
    expect(tonearmAngle('loading', 1)).toBeLessThan(ARM_PLAY_DEG)
    expect(tonearmAngle('loading', 3)).toBeCloseTo(ARM_PLAY_DEG * 0.85)
    expect(tonearmAngle('playing', 0)).toBe(ARM_PLAY_DEG)
    expect(tonearmAngle('zen', 0)).toBe(ARM_PLAY_DEG)
  })
})

describe('retro fan', () => {
  it('turns lazily at a whisper and a little brisker as the noise bed is raised', () => {
    expect(fanSpinSeconds(0)).toBe(3.2)
    expect(fanSpinSeconds(0.5)).toBeCloseTo(2.2)
    expect(fanSpinSeconds(1)).toBeCloseTo(1.2)
    expect(fanSpinSeconds(5)).toBeCloseTo(1.2)
    expect(fanSpinSeconds(-1)).toBe(3.2)
  })
})

describe('dropping a record on the platter', () => {
  const platter = (rect: Partial<DOMRect>) =>
    ({ getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0, ...rect }) }) as Element

  it('counts a drop inside the round platter, with a 12px margin for a thumb, and not in its square corners', () => {
    const target = platter({ left: 100, top: 100, width: 200, height: 200 })
    expect(isOverTarget(target, 200, 200)).toBe(true)
    expect(isOverTarget(target, 200, 100 - 11)).toBe(true)
    expect(isOverTarget(target, 200, 100 - 13)).toBe(false)
    // the corner of the bounding box lies outside the circle
    expect(isOverTarget(target, 105, 105)).toBe(false)
  })

  it('tests a platter seen at a slant against its ellipse, not a circle as wide as the record', () => {
    // a 200 x 100 rect: the round platter seen from above at about 60°
    const target = platter({ left: 0, top: 0, width: 200, height: 100 })
    expect(isOverTarget(target, 100, 50)).toBe(true)
    expect(isOverTarget(target, 100, -11)).toBe(true)
    expect(isOverTarget(target, 100, -13)).toBe(false)
    expect(isOverTarget(target, -11, 50)).toBe(true)
    // a circle of the rect's width would reach 50 px above it; the ellipse does not
    expect(isOverTarget(target, 100, -40)).toBe(false)
  })

  it('never counts a drop on a missing or unlaid-out platter', () => {
    expect(isOverTarget(null, 0, 0)).toBe(false)
    expect(isOverTarget(platter({}), 0, 0)).toBe(false)
  })
})
