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
const coverButton = () => screen.getByRole('button', { name: '翻開 Somi 紙雕夜' })

/** Steps the clock until the book stirs; returns the stir kind, or null if it stayed still the whole time. */
function advanceUntilStir(limitMs: number): string | null {
  for (let elapsed = 0; elapsed <= limitMs; elapsed += STEP_MS) {
    const stir = coverLayer().getAttribute('data-stir')
    if (stir) return stir
    act(() => {
      vi.advanceTimersByTime(STEP_MS)
    })
  }
  return null
}

describe('BookCover', () => {
  it('stirs now and then while left alone, and every third stir lets a firefly out', () => {
    renderCover()
    expect(coverLayer()).not.toHaveAttribute('data-stir')

    const kinds: (string | null)[] = []
    for (let i = 0; i < 3; i += 1) {
      kinds.push(advanceUntilStir(STIR_DELAY_MAX_MS + STEP_MS))
      act(() => {
        vi.advanceTimersByTime(STIR_MS)
      })
      expect(coverLayer()).not.toHaveAttribute('data-stir')
    }
    expect(kinds).toEqual(['peek', 'peek', 'firefly'])
  })

  it('holds still while the reader is moving, and stirs again once they rest', () => {
    renderCover()

    for (let second = 0; second < 20; second += 1) {
      fireEvent.pointerMove(coverLayer())
      act(() => {
        vi.advanceTimersByTime(1000)
      })
      expect(coverLayer()).not.toHaveAttribute('data-stir')
    }

    expect(advanceUntilStir(STIR_IDLE_MS + 2 * STIR_DELAY_MAX_MS)).toBe('peek')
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
    expect(coverLayer()).not.toHaveAttribute('data-stir')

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
