import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ResponsiveOverlay } from './ResponsiveOverlay'

describe('ResponsiveOverlay', () => {
  it('renders dialog when open, ignores clicks inside, and closes on backdrop click or Escape', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const onClose = vi.fn()

    render(
      <ResponsiveOverlay open={true} onClose={onClose} ariaLabel="測試面板">
        <button type="button">內部選項</button>
      </ResponsiveOverlay>,
    )

    expect(screen.getByRole('dialog', { name: '測試面板' })).toBeInTheDocument()

    const backdrop = screen.getByTestId('overlay-backdrop')
    const dialog = screen.getByRole('dialog', { name: '測試面板' })
    expect(backdrop.className).toContain('z-30')
    expect(backdrop.className).toContain('md:z-10')
    expect(dialog.className).toContain('z-40')

    await user.click(screen.getByRole('button', { name: '內部選項' }))
    expect(onClose).not.toHaveBeenCalled()

    await user.click(backdrop)
    expect(onClose).toHaveBeenCalledTimes(1)

    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})
