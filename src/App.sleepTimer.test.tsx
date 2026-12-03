import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SomiApp } from './App'
import { FakePlatformAdapter } from './test/fakes/fakePlatformAdapter'
import { FakeSoundEngine } from './test/fakes/fakeSoundEngine'

describe('SomiApp sleep timer', () => {
  it('displays default 30:00 tabular trigger button, opens timer panel with preset options, updates selection to 15 分 and 無限, and closes cleanly', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()
    const platform = new FakePlatformAdapter(false)

    const { container } = render(
      <SomiApp soundEngine={soundEngine} platform={platform} />,
    )

    const trigger = screen.getByRole('button', { name: /睡眠計時器/i })
    expect(trigger).toHaveTextContent('30:00')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')

    await user.click(trigger)

    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('dialog', { name: '睡眠計時器' })).toBeInTheDocument()
    expect(screen.getByText('最後 60 秒指數級柔和淡出')).toBeInTheDocument()

    for (const label of ['15 分', '30 分', '45 分', '60 分', '無限']) {
      const pill = screen.getByRole('button', { name: label })
      expect(pill).toBeInTheDocument()
      expect(pill.className).toContain('rounded-full')
      expect(pill.className).not.toContain('md:rounded-xl')
      expect(pill.className).toContain('min-h-[44px]')
      expect(pill.className).toContain('min-w-[44px]')
    }
    expect(screen.getByRole('button', { name: '30 分' })).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: '15 分' }))
    expect(trigger).toHaveTextContent('15:00')
    expect(screen.getByRole('button', { name: '15 分' })).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: '無限' }))
    expect(trigger).toHaveTextContent('∞')
    expect(screen.getByRole('button', { name: '無限' })).toHaveAttribute('aria-pressed', 'true')

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: '睡眠計時器' })).not.toBeInTheDocument()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')

    expect(container.innerHTML.toLowerCase()).not.toContain('#ffffff')
  })

  it('ticks countdown only while playing and triggers scheduleSleepFadeOut(60) once at 60 seconds remaining', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()
    const platform = new FakePlatformAdapter(false)

    render(<SomiApp soundEngine={soundEngine} platform={platform} />)

    const trigger = screen.getByRole('button', { name: /睡眠計時器/i })
    await user.click(trigger)
    await user.click(screen.getByRole('button', { name: '15 分' }))
    await user.click(screen.getByTestId('overlay-backdrop'))

    expect(trigger).toHaveTextContent('15:00')
    expect(trigger.querySelector('.tabular-nums')).not.toBeNull()

    // Idle: countdown does not advance
    act(() => {
      vi.advanceTimersByTime(10_000)
    })
    expect(trigger).toHaveTextContent('15:00')

    // Start playing
    await user.click(screen.getByRole('button', { name: /輕觸光球開始陪伴/i }))

    act(() => {
      vi.advanceTimersByTime(5_000)
    })
    expect(trigger).toHaveTextContent('14:55')
    expect(soundEngine.sleepFadeCalls).toEqual([])

    // Advance to 01:01 remaining (13m54s more => total 13m59s)
    act(() => {
      vi.advanceTimersByTime((13 * 60 + 54) * 1000)
    })
    expect(trigger).toHaveTextContent('01:01')
    expect(soundEngine.sleepFadeCalls).toEqual([])

    // Crossing into final 60 seconds schedules exponential fade-out once
    act(() => {
      vi.advanceTimersByTime(1_000)
    })
    expect(trigger).toHaveTextContent('01:00')
    expect(soundEngine.sleepFadeCalls).toEqual([60])

    // Subsequent seconds inside final 60s do not re-schedule
    act(() => {
      vi.advanceTimersByTime(30_000)
    })
    expect(trigger).toHaveTextContent('00:30')
    expect(soundEngine.sleepFadeCalls).toEqual([60])
  }, 15_000)

  it('cancels sleep fade-out when changing timer duration during the final 60s window', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()
    const platform = new FakePlatformAdapter(false)

    render(<SomiApp soundEngine={soundEngine} platform={platform} />)

    const trigger = screen.getByRole('button', { name: /睡眠計時器/i })
    await user.click(trigger)
    await user.click(screen.getByRole('button', { name: '15 分' }))
    await user.click(screen.getByTestId('overlay-backdrop'))

    await user.click(screen.getByRole('button', { name: /輕觸光球開始陪伴/i }))

    act(() => {
      vi.advanceTimersByTime((14 * 60 + 20) * 1000)
    })
    expect(trigger).toHaveTextContent('00:40')
    expect(soundEngine.sleepFadeCalls).toEqual([60])
    expect(soundEngine.cancelSleepFadeCount).toBe(0)

    await user.click(trigger)
    await user.click(screen.getByRole('button', { name: '45 分' }))

    expect(soundEngine.cancelSleepFadeCount).toBe(1)
    expect(trigger).toHaveTextContent('45:00')
    expect(platform.systemSleepCalls).toBe(0)
  }, 15_000)

  it('cancels sleep fade-out when switching to 無限 during the final 60s window and continues playing', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()
    const platform = new FakePlatformAdapter(false)

    render(<SomiApp soundEngine={soundEngine} platform={platform} />)

    const trigger = screen.getByRole('button', { name: /睡眠計時器/i })
    await user.click(trigger)
    await user.click(screen.getByRole('button', { name: '15 分' }))
    await user.click(screen.getByTestId('overlay-backdrop'))

    const orbButton = screen.getByRole('button', { name: /輕觸光球開始陪伴/i })
    await user.click(orbButton)

    act(() => {
      vi.advanceTimersByTime((14 * 60 + 20) * 1000)
    })
    expect(soundEngine.sleepFadeCalls).toEqual([60])

    await user.click(trigger)
    await user.click(screen.getByRole('button', { name: '無限' }))
    await user.click(screen.getByTestId('overlay-backdrop'))

    expect(soundEngine.cancelSleepFadeCount).toBe(1)
    expect(trigger).toHaveTextContent('∞')

    act(() => {
      vi.advanceTimersByTime(120_000)
    })
    expect(orbButton).toHaveAttribute('aria-pressed', 'true')
    expect(orbButton).toHaveAttribute('data-status', 'zen')
    expect(soundEngine.isPlaying).toBe(true)
    expect(soundEngine.pauseCalls).toEqual([])
    expect(platform.systemSleepCalls).toBe(0)
  }, 15_000)

  it('cancels sleep fade-out and freezes countdown when manually pausing during the final 60s window', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()
    const platform = new FakePlatformAdapter(false)

    render(<SomiApp soundEngine={soundEngine} platform={platform} />)

    const trigger = screen.getByRole('button', { name: /睡眠計時器/i })
    await user.click(trigger)
    await user.click(screen.getByRole('button', { name: '15 分' }))
    await user.click(screen.getByTestId('overlay-backdrop'))

    const orbButton = screen.getByRole('button', { name: /輕觸光球開始陪伴/i })
    await user.click(orbButton)

    act(() => {
      vi.advanceTimersByTime((14 * 60 + 30) * 1000)
    })
    expect(trigger).toHaveTextContent('00:30')
    expect(soundEngine.sleepFadeCalls).toEqual([60])

    await user.click(orbButton)
    expect(soundEngine.cancelSleepFadeCount).toBe(1)
    expect(soundEngine.pauseCalls).toEqual([{ fadeOutSec: 1.5 }])
    expect(orbButton).toHaveAttribute('data-status', 'idle')
    expect(platform.systemSleepCalls).toBe(0)

    act(() => {
      vi.advanceTimersByTime(15_000)
    })
    expect(trigger).toHaveTextContent('00:30')

    // Resuming from 00:30 schedules fade for remaining 30s
    await user.click(orbButton)
    expect(soundEngine.sleepFadeCalls).toEqual([60, 30])
  }, 15_000)

  it('transitions to completed with goodnight copy when countdown hits zero, resets duration, and restarts playback on single orb click', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()
    const platform = new FakePlatformAdapter(false)

    render(<SomiApp soundEngine={soundEngine} platform={platform} />)

    const trigger = screen.getByRole('button', { name: /睡眠計時器/i })
    await user.click(trigger)
    await user.click(screen.getByRole('button', { name: '15 分' }))
    await user.click(screen.getByTestId('overlay-backdrop'))

    const orbButton = screen.getByRole('button', { name: /輕觸光球開始陪伴/i })
    await user.click(orbButton)

    act(() => {
      vi.advanceTimersByTime(15 * 60 * 1000)
    })

    expect(soundEngine.sleepFadeCalls).toEqual([60])
    expect(soundEngine.cancelSleepFadeCount).toBe(0)
    expect(soundEngine.pauseCalls).toHaveLength(1)

    expect(orbButton).toHaveAttribute('data-status', 'completed')
    expect(orbButton).toHaveAttribute('aria-pressed', 'false')
    expect(Number.parseFloat(screen.getByTestId('orb-outer').style.opacity)).toBeCloseTo(0.35, 2)
    expect(Number.parseFloat(screen.getByTestId('orb-core').style.opacity)).toBeCloseTo(0.35, 2)
    expect(screen.getByText('晚安，夜深了')).toBeInTheDocument()
    expect(screen.getByText('願這段靜謐陪伴你安穩入眠 · 輕觸光球可再次開始')).toBeInTheDocument()
    expect(trigger).toHaveTextContent('15:00')

    await user.click(orbButton)

    expect(soundEngine.playCalls).toEqual([
      { trackId: 'deep-mist', fadeInSec: 1.5 },
      { trackId: 'deep-mist', fadeInSec: 1.5 },
    ])
    expect(orbButton).toHaveAttribute('data-status', 'playing')
    expect(orbButton).toHaveAttribute('aria-pressed', 'true')

    act(() => {
      vi.advanceTimersByTime(5_000)
    })
    expect(trigger).toHaveTextContent('14:55')
  }, 15_000)

  it('completely omits the desktop sleep switch from DOM when platform.isDesktop is false', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()
    const platform = new FakePlatformAdapter(false)

    render(<SomiApp soundEngine={soundEngine} platform={platform} />)

    await user.click(screen.getByRole('button', { name: /睡眠計時器/i }))

    expect(screen.queryByRole('switch', { name: /倒數結束後讓電腦進入休眠/i })).not.toBeInTheDocument()
    expect(screen.queryByText('倒數結束後讓電腦進入休眠')).not.toBeInTheDocument()
    expect(screen.queryByText('僅本次生效（防誤觸）')).not.toBeInTheDocument()
  })

  it('shows desktop sleep switch when isDesktop is true, shows armed indicator, calls requestSystemSleep once on completion, and auto-resets switch to false', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()
    const platform = new FakePlatformAdapter(true)

    render(<SomiApp soundEngine={soundEngine} platform={platform} />)

    const trigger = screen.getByRole('button', { name: /睡眠計時器/i })
    expect(screen.queryByTestId('desktop-sleep-indicator')).not.toBeInTheDocument()

    await user.click(trigger)
    await user.click(screen.getByRole('button', { name: '15 分' }))

    const sleepSwitch = screen.getByRole('switch', { name: '倒數結束後讓電腦進入休眠' })
    expect(sleepSwitch).toHaveAttribute('aria-checked', 'false')
    expect(screen.getByText('僅本次生效（防誤觸）')).toBeInTheDocument()

    await user.click(sleepSwitch)
    expect(sleepSwitch).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByTestId('desktop-sleep-indicator')).toBeInTheDocument()

    await user.click(screen.getByTestId('overlay-backdrop'))

    const orbButton = screen.getByRole('button', { name: /輕觸光球開始陪伴/i })
    await user.click(orbButton)

    // Natural countdown completion triggers requestSystemSleep once and resets switch
    act(() => {
      vi.advanceTimersByTime(15 * 60 * 1000)
    })

    expect(platform.systemSleepCalls).toBe(1)
    expect(screen.queryByTestId('desktop-sleep-indicator')).not.toBeInTheDocument()

    await user.click(trigger)
    expect(screen.getByRole('switch', { name: '倒數結束後讓電腦進入休眠' })).toHaveAttribute(
      'aria-checked',
      'false',
    )
    await user.click(screen.getByTestId('overlay-backdrop'))

    // Running a second timer after restart does not sleep again unless re-armed
    await user.click(orbButton)
    act(() => {
      vi.advanceTimersByTime(15 * 60 * 1000)
    })
    expect(platform.systemSleepCalls).toBe(1)
  }, 20_000)

  it('does not call requestSystemSleep when desktop sleep is armed but user manually pauses or switches to 無限', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()
    const platform = new FakePlatformAdapter(true)

    render(<SomiApp soundEngine={soundEngine} platform={platform} />)

    const trigger = screen.getByRole('button', { name: /睡眠計時器/i })
    await user.click(trigger)
    await user.click(screen.getByRole('button', { name: '15 分' }))
    await user.click(screen.getByRole('switch', { name: '倒數結束後讓電腦進入休眠' }))
    await user.click(screen.getByTestId('overlay-backdrop'))

    const orbButton = screen.getByRole('button', { name: /輕觸光球開始陪伴/i })
    await user.click(orbButton)

    act(() => {
      vi.advanceTimersByTime(60_000)
    })

    // Manual pause does not trigger sleep
    await user.click(orbButton)
    expect(platform.systemSleepCalls).toBe(0)

    // Resume and switch to 無限 does not trigger sleep
    await user.click(orbButton)
    await user.click(trigger)
    await user.click(screen.getByRole('button', { name: '無限' }))
    await user.click(screen.getByTestId('overlay-backdrop'))

    act(() => {
      vi.advanceTimersByTime(15 * 60 * 1000)
    })
    expect(platform.systemSleepCalls).toBe(0)
  }, 15_000)

  it('opens TimerPanel mutually exclusively with NoisePanel and closes on clicking outside', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()

    render(<SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />)

    const noiseTrigger = screen.getByRole('button', { name: '柔和底噪微調' })
    const timerTrigger = screen.getByRole('button', { name: /睡眠計時器/i })

    await user.click(noiseTrigger)
    expect(screen.getByRole('dialog', { name: '柔和底噪微調' })).toBeInTheDocument()

    await user.click(timerTrigger)
    expect(screen.queryByRole('dialog', { name: '柔和底噪微調' })).not.toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: '睡眠計時器' })).toBeInTheDocument()

    // Desktop stacking ensures backdrop does not sit over header or ControlDock triggers while dialog stays on top
    const header = screen.getByRole('banner')
    const backdrop = screen.getByTestId('overlay-backdrop')
    const dialog = screen.getByRole('dialog', { name: '睡眠計時器' })
    const dockPill = timerTrigger.closest('[data-testid="control-dock-pill"]')
    expect(header.className).toContain('md:z-30')
    expect(backdrop.className).toContain('z-30')
    expect(backdrop.className).toContain('md:z-10')
    expect(dialog.className).toContain('z-40')
    expect(dockPill).not.toBeNull()
    expect(dockPill!.className).toContain('relative')
    expect(dockPill!.className).toContain('md:z-30')

    // Switching directly between triggers (Timer -> Noise -> About) works seamlessly
    await user.click(noiseTrigger)
    expect(screen.queryByRole('dialog', { name: '睡眠計時器' })).not.toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: '柔和底噪微調' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '關於 Somi' }))
    expect(screen.queryByRole('dialog', { name: '柔和底噪微調' })).not.toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: '關於 Somi' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '關閉關於視窗' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.click(timerTrigger)
    expect(screen.getByRole('dialog', { name: '睡眠計時器' })).toBeInTheDocument()
    await user.click(screen.getByText('Somi'))
    expect(screen.queryByRole('dialog', { name: '睡眠計時器' })).not.toBeInTheDocument()
  })
})
