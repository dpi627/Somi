import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SomiApp } from './App'
import { FakePlatformAdapter } from './test/fakes/fakePlatformAdapter'
import { FakeSoundEngine } from './test/fakes/fakeSoundEngine'

describe('SomiApp About / General Wellness modal & Phase 2 frameless header', () => {
  it('opens About modal from discreet top-right i button with acoustic principles, shortcuts, and General Wellness disclaimer, and closes on Esc, backdrop, or close button', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()
    const platform = new FakePlatformAdapter(false)

    const { container } = render(
      <SomiApp soundEngine={soundEngine} platform={platform} />,
    )

    const rootShell = container.firstElementChild as HTMLElement
    const infoButton = screen.getByRole('button', { name: '關於 Somi' })
    expect(infoButton).toHaveAttribute('aria-expanded', 'false')
    expect(infoButton).toHaveAttribute('aria-haspopup', 'dialog')
    expect(infoButton.className).toContain('opacity-35')
    expect(infoButton.className).toContain('hover:opacity-75')
    expect(infoButton.className).toContain('min-w-[44px]')
    expect(infoButton.className).toContain('min-h-[44px]')

    // Opening TimerPanel first, then clicking i switches mutually exclusively to About modal
    await user.click(screen.getByRole('button', { name: /睡眠計時器/i }))
    expect(rootShell).toHaveAttribute('data-active-panel', 'timer')
    expect(screen.getByRole('dialog', { name: '睡眠計時器' })).toBeInTheDocument()

    await user.click(infoButton)
    expect(rootShell).toHaveAttribute('data-active-panel', 'about')
    expect(infoButton).toHaveAttribute('aria-expanded', 'true')
    expect(screen.queryByRole('dialog', { name: '睡眠計時器' })).not.toBeInTheDocument()

    const dialog = screen.getByRole('dialog', { name: '關於 Somi' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog.className).toContain('backdrop-blur-[28px]')
    expect(dialog.style.backgroundColor).toBe('rgba(22, 27, 40, 0.88)')
    expect(dialog.style.border).toContain('rgba(220, 224, 234, 0.08)')

    // Acoustic principles summary
    expect(dialog).toHaveTextContent('≤ 4 kHz')
    expect(dialog).toHaveTextContent('統一響度')
    expect(dialog).toHaveTextContent('平滑淡')
    expect(dialog).toHaveTextContent('粉紅')
    expect(dialog).toHaveTextContent('布朗')

    // Full desktop keyboard shortcut cheat sheet
    for (const keyLabel of ['Space', '← / →', '↑ / ↓', 'M', 'Z', 'Esc']) {
      expect(within(dialog).getByText(keyLabel)).toBeInTheDocument()
    }

    // Explicit General Wellness non-medical disclaimer
    expect(dialog).toHaveTextContent(
      '本應用僅提供放鬆與營造睡眠氛圍之用，非醫療器材，亦不具診斷或治療失眠之功效。',
    )
    expect(container.innerHTML.toLowerCase()).not.toContain('#ffffff')

    // Clicking inside the dialog keeps it open
    await user.click(within(dialog).getByText('關於 Somi'))
    expect(screen.getByRole('dialog', { name: '關於 Somi' })).toBeInTheDocument()

    // Esc closes the modal
    await user.keyboard('{Escape}')
    expect(rootShell).toHaveAttribute('data-active-panel', 'none')
    expect(infoButton).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('dialog', { name: '關於 Somi' })).not.toBeInTheDocument()

    // Re-open and close by clicking backdrop outside
    await user.click(infoButton)
    expect(screen.getByRole('dialog', { name: '關於 Somi' })).toBeInTheDocument()
    await user.click(screen.getByTestId('about-backdrop'))
    expect(screen.queryByRole('dialog', { name: '關於 Somi' })).not.toBeInTheDocument()
    expect(rootShell).toHaveAttribute('data-active-panel', 'none')

    // Re-open and close via close button
    await user.click(infoButton)
    const closeButton = screen.getByRole('button', { name: '關閉關於視窗' })
    expect(closeButton.className).toContain('min-w-[44px]')
    expect(closeButton.className).toContain('min-h-[44px]')
    await user.click(closeButton)
    expect(screen.queryByRole('dialog', { name: '關於 Somi' })).not.toBeInTheDocument()
    expect(rootShell).toHaveAttribute('data-active-panel', 'none')
  })

  it('pauses the 15s Zen Mode idle countdown while About modal is open and resumes countdown after closing', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()

    render(<SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />)

    const orbButton = screen.getByRole('button', { name: /輕觸光球開始陪伴/i })
    await user.click(orbButton)
    expect(orbButton).toHaveAttribute('data-status', 'playing')

    act(() => {
      vi.advanceTimersByTime(10_000)
    })

    // Open About modal: Zen countdown must pause
    await user.click(screen.getByRole('button', { name: '關於 Somi' }))
    expect(screen.getByRole('dialog', { name: '關於 Somi' })).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(30_000)
    })
    expect(orbButton).toHaveAttribute('data-status', 'playing')

    // Manual Z shortcut while About modal is open must not enter Zen
    await user.keyboard('z')
    expect(orbButton).toHaveAttribute('data-status', 'playing')

    // Close About modal -> fresh 15s idle countdown starts
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: '關於 Somi' })).not.toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(14_999)
    })
    expect(orbButton).toHaveAttribute('data-status', 'playing')

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(orbButton).toHaveAttribute('data-status', 'zen')
  })

  it('preserves 36px top breathing space and completely hides frameless window controls when platform.isDesktop is false', () => {
    const soundEngine = new FakeSoundEngine()
    const platform = new FakePlatformAdapter(false)

    const { container } = render(
      <SomiApp soundEngine={soundEngine} platform={platform} />,
    )

    const topSpace = screen.getByTestId('top-breathing-space')
    expect(topSpace.className).toContain('h-9')
    expect(topSpace.className).toContain('min-h-[36px]')

    expect(container.querySelector('[data-tauri-drag-region]')).toBeNull()
    expect(screen.queryByRole('button', { name: '縮至系統匣' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '最小化' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '關閉' })).not.toBeInTheDocument()
  })

  it('renders frameless drag region and 3 low-opacity window buttons when platform.isDesktop is true and invokes corresponding platform methods', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()
    const platform = new FakePlatformAdapter(true)

    const { container } = render(
      <SomiApp soundEngine={soundEngine} platform={platform} />,
    )

    const framelessHeader = screen.getByTestId('frameless-header')
    expect(framelessHeader.className).toContain('h-9')
    expect(framelessHeader.className).toContain('min-h-[36px]')

    const dragRegion = container.querySelector('[data-tauri-drag-region]')
    expect(dragRegion).not.toBeNull()

    const trayButton = screen.getByRole('button', { name: '縮至系統匣' })
    const minimizeButton = screen.getByRole('button', { name: '最小化' })
    const closeButton = screen.getByRole('button', { name: '關閉' })

    for (const button of [trayButton, minimizeButton, closeButton]) {
      expect(button.className).toContain('opacity-35')
      expect(button.className).toContain('hover:opacity-75')
      expect(button.className).toContain('min-w-[44px]')
      expect(button.className).toContain('min-h-[36px]')
    }

    expect(container.innerHTML.toLowerCase()).not.toContain('#ffffff')

    await user.click(trayButton)
    expect(platform.minimizeToTrayCalls).toBe(1)
    expect(platform.minimizeWindowCalls).toBe(0)
    expect(platform.closeWindowCalls).toBe(0)

    await user.click(minimizeButton)
    expect(platform.minimizeToTrayCalls).toBe(1)
    expect(platform.minimizeWindowCalls).toBe(1)
    expect(platform.closeWindowCalls).toBe(0)

    await user.click(closeButton)
    expect(platform.minimizeToTrayCalls).toBe(1)
    expect(platform.minimizeWindowCalls).toBe(1)
    expect(platform.closeWindowCalls).toBe(1)
  })
})
