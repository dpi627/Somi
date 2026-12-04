import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SomiApp } from './App'
import { PREFERENCES_STORAGE_KEY } from './storage/preferences'
import { FakePlatformAdapter } from './test/fakes/fakePlatformAdapter'
import { FakeSoundEngine } from './test/fakes/fakeSoundEngine'
import { getPlatter } from './test/somiQueries'

describe('SomiApp local preferences persistence and safe fallback', () => {
  it('persists track, volume, noise, and timer changes to localStorage and restores them on remount without auto-playing', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const initialEngine = new FakeSoundEngine()

    const { unmount } = render(
      <SomiApp soundEngine={initialEngine} platform={new FakePlatformAdapter(false)} />,
    )

    // 1. Switch track to Slow Tide
    await user.click(screen.getByRole('button', { name: '月光潮汐 · Moon Tide' }))

    // 2. Adjust master volume to 45%
    fireEvent.change(screen.getByRole('slider', { name: '主音量' }), {
      target: { value: '45' },
    })

    // 3. Open NoisePanel, select Pink Noise, and adjust blend level to 75%
    await user.click(screen.getByRole('button', { name: '柔和底噪微調' }))
    await user.click(screen.getByRole('button', { name: '粉紅噪音' }))
    fireEvent.change(screen.getByRole('slider', { name: '底噪疊加比例' }), {
      target: { value: '75' },
    })
    await user.keyboard('{Escape}')

    // 4. Open TimerPanel and select 45 分
    await user.click(screen.getByRole('button', { name: /睡眠計時器/i }))
    await user.click(screen.getByRole('button', { name: '45 分' }))
    await user.keyboard('{Escape}')

    const rawStored = localStorage.getItem(PREFERENCES_STORAGE_KEY)
    expect(rawStored).not.toBeNull()
    expect(JSON.parse(rawStored!)).toEqual({
      version: 1,
      trackId: 'moon-tide',
      masterVolume: 0.45,
      noiseType: 'pink',
      noiseLevel: 0.75,
      timerMinutes: 45,
    })

    unmount()

    // Simulate reopening page with a brand-new SoundEngine
    const reloadedEngine = new FakeSoundEngine()
    const reloadedRender = render(
      <SomiApp soundEngine={reloadedEngine} platform={new FakePlatformAdapter(false)} />,
    )

    const rootShell = reloadedRender.container.firstElementChild as HTMLElement
    expect(rootShell).toHaveAttribute('data-theme-track', 'moon-tide')
    expect(screen.getByRole('button', { name: '月光潮汐 · Moon Tide' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    const volumeSlider = screen.getByRole('slider', { name: '主音量' }) as HTMLInputElement
    expect(volumeSlider.value).toBe('45')
    expect(reloadedEngine.masterVolume).toBeCloseTo(0.45, 4)

    expect(screen.getByTestId('noise-active-indicator')).toBeInTheDocument()
    expect(reloadedEngine.noiseType).toBe('pink')
    expect(reloadedEngine.noiseLevel).toBeCloseTo(0.75, 4)

    await user.click(screen.getByRole('button', { name: '柔和底噪微調' }))
    expect(screen.getByRole('button', { name: '粉紅噪音' })).toHaveAttribute('aria-pressed', 'true')
    expect((screen.getByRole('slider', { name: '底噪疊加比例' }) as HTMLInputElement).value).toBe(
      '75',
    )
    await user.keyboard('{Escape}')

    const timerTrigger = screen.getByRole('button', { name: /睡眠計時器/i })
    expect(timerTrigger).toHaveTextContent('45:00')
    await user.click(timerTrigger)
    expect(screen.getByRole('button', { name: '45 分' })).toHaveAttribute('aria-pressed', 'true')
    await user.keyboard('{Escape}')

    // Must remain idle without auto-playing (browser autoplay compliance)
    const orbButton = getPlatter()
    expect(orbButton).toHaveAttribute('data-status', 'idle')
    expect(reloadedEngine.playCalls).toEqual([])

    // Manual play after reload uses the restored track
    await user.click(orbButton)
    expect(reloadedEngine.playCalls).toEqual([{ trackId: 'moon-tide', fadeInSec: 1.5 }])
    await user.click(orbButton)

    // Switching timer to 無限 (null) persists and restores as ∞ across remount
    await user.click(timerTrigger)
    await user.click(screen.getByRole('button', { name: '無限' }))
    await user.keyboard('{Escape}')
    expect(JSON.parse(localStorage.getItem(PREFERENCES_STORAGE_KEY)!).timerMinutes).toBeNull()

    reloadedRender.unmount()
    const infiniteEngine = new FakeSoundEngine()
    render(<SomiApp soundEngine={infiniteEngine} platform={new FakePlatformAdapter(false)} />)
    expect(screen.getByRole('button', { name: /睡眠計時器/i })).toHaveTextContent('∞')
    expect(infiniteEngine.playCalls).toEqual([])
  })

  it('silently falls back or normalizes when localStorage contains corrupt JSON, wrong version, or out-of-range fields', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })

    // 1. Corrupt JSON
    localStorage.setItem(PREFERENCES_STORAGE_KEY, '{corrupt-json')
    const corruptEngine = new FakeSoundEngine()
    const { container, unmount } = render(
      <SomiApp soundEngine={corruptEngine} platform={new FakePlatformAdapter(false)} />,
    )

    expect(container.firstElementChild).toHaveAttribute('data-theme-track', 'cloud-forest')
    expect((screen.getByRole('slider', { name: '主音量' }) as HTMLInputElement).value).toBe('65')
    expect(screen.queryByTestId('noise-active-indicator')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /睡眠計時器/i })).toHaveTextContent('30:00')
    expect(corruptEngine.playCalls).toEqual([])
    expect(container.innerHTML.toLowerCase()).not.toContain('#ffffff')
    unmount()

    // 2. Incompatible version
    localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({
        version: 2,
        trackId: 'bamboo-rain',
        masterVolume: 0.2,
        noiseType: 'brown',
        noiseLevel: 0.9,
        timerMinutes: 60,
      }),
    )
    const wrongVersionRender = render(
      <SomiApp soundEngine={new FakeSoundEngine()} platform={new FakePlatformAdapter(false)} />,
    )
    expect(wrongVersionRender.container.firstElementChild).toHaveAttribute(
      'data-theme-track',
      'cloud-forest',
    )
    expect(screen.getByRole('button', { name: /睡眠計時器/i })).toHaveTextContent('30:00')
    wrongVersionRender.unmount()

    // 3. Valid v1 with out-of-range volume/noiseLevel and invalid noise/timer fields
    localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        trackId: 'quiet-rain', // a v1 id from before the five records: migrates to its new home
        masterVolume: 1.75,
        noiseType: 'white',
        noiseLevel: -0.5,
        timerMinutes: 99,
      }),
    )
    const normalizedEngine = new FakeSoundEngine()
    const normalizedRender = render(
      <SomiApp soundEngine={normalizedEngine} platform={new FakePlatformAdapter(false)} />,
    )

    expect(normalizedRender.container.firstElementChild).toHaveAttribute(
      'data-theme-track',
      'bamboo-rain',
    )
    expect((screen.getByRole('slider', { name: '主音量' }) as HTMLInputElement).value).toBe('100')
    expect(normalizedEngine.masterVolume).toBe(1)
    expect(normalizedEngine.noiseType).toBe('off')
    expect(normalizedEngine.noiseLevel).toBe(0)
    await user.click(screen.getByRole('button', { name: '柔和底噪微調' }))
    expect((screen.getByRole('slider', { name: '底噪疊加比例' }) as HTMLInputElement).value).toBe(
      '0',
    )
    await user.keyboard('{Escape}')
    expect(screen.getByRole('button', { name: /睡眠計時器/i })).toHaveTextContent('30:00')
  })

  it('operates safely without throwing when Storage.prototype.getItem and setItem throw SecurityError', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const getItemSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked by privacy settings', 'SecurityError')
    })
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Blocked by privacy settings', 'SecurityError')
    })

    const soundEngine = new FakeSoundEngine()
    const { container } = render(
      <SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />,
    )

    expect(getItemSpy).toHaveBeenCalledWith(PREFERENCES_STORAGE_KEY)
    expect(container.firstElementChild).toHaveAttribute('data-theme-track', 'cloud-forest')
    expect((screen.getByRole('slider', { name: '主音量' }) as HTMLInputElement).value).toBe('65')

    await user.click(screen.getByRole('button', { name: '竹林夜雨 · Bamboo Rain' }))
    fireEvent.change(screen.getByRole('slider', { name: '主音量' }), {
      target: { value: '50' },
    })

    expect(setItemSpy).toHaveBeenCalled()
    expect(container.firstElementChild).toHaveAttribute('data-theme-track', 'bamboo-rain')
    expect(soundEngine.masterVolume).toBeCloseTo(0.5, 4)
  })

  it('never persists or restores the Phase 2 desktop auto-sleep switch across remounts', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })

    const { unmount } = render(
      <SomiApp soundEngine={new FakeSoundEngine()} platform={new FakePlatformAdapter(true)} />,
    )

    const timerTrigger = screen.getByRole('button', { name: /睡眠計時器/i })
    await user.click(timerTrigger)
    await user.click(screen.getByRole('button', { name: '15 分' }))

    const sleepSwitch = screen.getByRole('switch', { name: '倒數結束後讓電腦進入休眠' })
    await user.click(sleepSwitch)
    expect(sleepSwitch).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByTestId('desktop-sleep-indicator')).toBeInTheDocument()
    await user.keyboard('{Escape}')

    // Even after changing another preference, sleepComputerOnEnd must stay excluded from storage
    await user.click(screen.getByRole('button', { name: '月光潮汐 · Moon Tide' }))

    const stored = JSON.parse(localStorage.getItem(PREFERENCES_STORAGE_KEY)!)
    expect(stored).toEqual({
      version: 1,
      trackId: 'moon-tide',
      masterVolume: 0.65,
      noiseType: 'off',
      noiseLevel: 0.35,
      timerMinutes: 15,
    })
    expect('sleepComputerOnEnd' in stored).toBe(false)

    unmount()

    // Even if storage were tampered to include sleepComputerOnEnd: true, reload resets it to false
    localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({ ...stored, sleepComputerOnEnd: true }),
    )

    render(
      <SomiApp soundEngine={new FakeSoundEngine()} platform={new FakePlatformAdapter(true)} />,
    )

    expect(screen.queryByTestId('desktop-sleep-indicator')).not.toBeInTheDocument()
    const reloadedTrigger = screen.getByRole('button', { name: /睡眠計時器/i })
    expect(reloadedTrigger).toHaveTextContent('15:00')
    await user.click(reloadedTrigger)
    expect(screen.getByRole('switch', { name: '倒數結束後讓電腦進入休眠' })).toHaveAttribute(
      'aria-checked',
      'false',
    )
  })
})
