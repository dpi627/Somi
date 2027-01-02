import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  BookCover,
  COVER_OPEN_MS,
  COVER_REVEAL_MS,
  nextStirDelay,
  STIR_DELAY_MAX_MS,
  STIR_DELAY_MIN_MS,
  STIR_IDLE_MS,
  STIR_MS,
} from './BookCover'

const STEP_MS = 100

function renderCover(reducedMotion = false) {
  const handlers = { onOpen: vi.fn(), onReveal: vi.fn(), onGone: vi.fn() }
  render(<BookCover reducedMotion={reducedMotion} {...handlers} />)
  return handlers
}

const coverLayer = () => document.querySelector('.somi-cover') as HTMLElement
const coverButton = () => screen.getByRole('button', { name: '翻開 Somi 故事書' })

/** Steps the clock until the book stirs; returns how long that took, or null if it stayed still the whole time. */
function advanceUntilStir(limitMs: number): number | null {
  for (let elapsed = 0; elapsed <= limitMs; elapsed += STEP_MS) {
    if (coverLayer().hasAttribute('data-stirring')) return elapsed
    act(() => {
      vi.advanceTimersByTime(STEP_MS)
    })
  }
  return null
}

describe('BookCover', () => {
  it('stirs three seconds after it is shut, then every five to nine seconds while left alone', () => {
    renderCover()
    expect(coverLayer()).not.toHaveAttribute('data-stirring')
    expect(advanceUntilStir(STIR_DELAY_MAX_MS)).toBe(3000)

    for (let i = 0; i < 6; i += 1) {
      act(() => {
        vi.advanceTimersByTime(STIR_MS)
      })
      expect(coverLayer()).not.toHaveAttribute('data-stirring')
      const between = STIR_MS + advanceUntilStir(STIR_DELAY_MAX_MS + STEP_MS)!
      expect(between).toBeGreaterThanOrEqual(5000)
      expect(between).toBeLessThanOrEqual(9000 + STEP_MS)
    }
  })

  it('holds still while the reader is moving, and stirs again once they rest', () => {
    renderCover()

    for (let second = 0; second < 20; second += 1) {
      fireEvent.pointerMove(coverLayer())
      act(() => {
        vi.advanceTimersByTime(1000)
      })
      expect(coverLayer()).not.toHaveAttribute('data-stirring')
    }

    // It waits out the quiet time from the last movement, and no longer.
    expect(advanceUntilStir(STIR_IDLE_MS)).toBe(STIR_IDLE_MS - 1000)
  })

  it('opens in order: paper sound in the tap, the reveal as the camera dives, then the layer is gone', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const { onOpen, onReveal, onGone } = renderCover()

    expect(advanceUntilStir(STIR_DELAY_MAX_MS + STEP_MS)).not.toBeNull()
    await user.click(coverButton())

    expect(onOpen).toHaveBeenCalledTimes(1)
    expect(onReveal).not.toHaveBeenCalled()
    expect(coverLayer()).toHaveAttribute('data-state', 'opening')
    // a stir in progress gives way to the opening
    expect(coverLayer()).not.toHaveAttribute('data-stirring')

    act(() => {
      vi.advanceTimersByTime(COVER_REVEAL_MS)
    })
    expect(onReveal).toHaveBeenCalledTimes(1)
    expect(onGone).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(COVER_OPEN_MS - COVER_REVEAL_MS)
    })
    expect(onGone).toHaveBeenCalledTimes(1)

    await user.click(coverButton())
    expect(onOpen).toHaveBeenCalledTimes(1)
    expect(advanceUntilStir(STIR_DELAY_MAX_MS + STEP_MS)).toBeNull()
  })

  it('glows about to open while pressed, falls shut when the pointer slides off, and opens only on letting go', () => {
    const onStateChange = vi.fn()
    const onOpen = vi.fn()
    render(<BookCover reducedMotion={false} onOpen={onOpen} onReveal={vi.fn()} onGone={vi.fn()} onStateChange={onStateChange} />)
    const button = coverButton()
    const down = { isPrimary: true, button: 0, buttons: 1, pointerId: 1 }

    fireEvent.pointerDown(button, down)
    expect(coverLayer()).toHaveAttribute('data-pressed', 'true')
    expect(onStateChange).toHaveBeenLastCalledWith({ opening: false, stirring: false, pressed: true })

    fireEvent.pointerLeave(button, down)
    expect(coverLayer()).not.toHaveAttribute('data-pressed')
    expect(onOpen).not.toHaveBeenCalled()

    // back onto the book with the button still down: about to open again
    fireEvent.pointerEnter(button, down)
    expect(coverLayer()).toHaveAttribute('data-pressed', 'true')
    fireEvent.pointerUp(button, { ...down, buttons: 0 })
    fireEvent.click(button, { detail: 1 })
    expect(onOpen).toHaveBeenCalledTimes(1)
    expect(coverLayer()).toHaveAttribute('data-state', 'opening')
    expect(onStateChange).toHaveBeenLastCalledWith({ opening: true, stirring: false, pressed: false })
  })

  it('does not press again when the pointer comes back with the button already up', () => {
    renderCover()
    const button = coverButton()
    fireEvent.pointerDown(button, { isPrimary: true, button: 0, buttons: 1, pointerId: 1 })
    fireEvent.pointerLeave(button, { pointerId: 1 })
    fireEvent.pointerEnter(button, { pointerId: 1, buttons: 0 })
    expect(coverLayer()).not.toHaveAttribute('data-pressed')
  })

  it('never stirs under reduced motion, and opens straight away', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const { onOpen, onReveal, onGone } = renderCover(true)

    expect(advanceUntilStir(3 * STIR_DELAY_MAX_MS)).toBeNull()

    await user.click(coverButton())
    act(() => {
      vi.advanceTimersByTime(0)
    })
    expect(onOpen).toHaveBeenCalledTimes(1)
    expect(onReveal).toHaveBeenCalledTimes(1)
    expect(onGone).toHaveBeenCalledTimes(1)
  })

  it('keeps every rest between stirs inside the allowed range', () => {
    for (let stirCount = 0; stirCount <= 50; stirCount += 1) {
      for (const r of [0, 0.5, 0.999]) {
        const delay = nextStirDelay(stirCount, () => r)
        expect(delay).toBeGreaterThanOrEqual(STIR_DELAY_MIN_MS)
        expect(delay).toBeLessThanOrEqual(STIR_DELAY_MAX_MS)
      }
    }
  })
})
