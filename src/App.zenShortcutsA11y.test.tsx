import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SomiApp } from './App'
import { FakePlatformAdapter } from './test/fakes/fakePlatformAdapter'
import { FakeSoundEngine } from './test/fakes/fakeSoundEngine'
import { PAGE_FOLD_MS } from './scene3d/timings'
import { getBook, getPlatter, getSleeve, getWorld } from './test/somiQueries'

function setDocumentVisibility(state: 'visible' | 'hidden'): void {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => state,
  })
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    get: () => state === 'hidden',
  })
  document.dispatchEvent(new Event('visibilitychange'))
}

function mockMatchMedia(initialMatches: boolean) {
  let matches = initialMatches
  const listeners = new Set<(event: MediaQueryListEvent) => void>()

  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      get matches() {
        return query === '(prefers-reduced-motion: reduce)' ? matches : false
      },
      media: query,
      onchange: null,
      addEventListener: (_: string, cb: (e: MediaQueryListEvent) => void) => {
        listeners.add(cb)
      },
      removeEventListener: (_: string, cb: (e: MediaQueryListEvent) => void) => {
        listeners.delete(cb)
      },
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => true,
    }),
  })

  return {
    setMatches(next: boolean) {
      matches = next
      const event = {
        matches: next,
        media: '(prefers-reduced-motion: reduce)',
      } as MediaQueryListEvent
      for (const listener of listeners) {
        listener(event)
      }
    },
  }
}

describe('SomiApp Zen Mode, keyboard shortcuts, visibility battery saving, and reduced motion', () => {
  afterEach(() => {
    setDocumentVisibility('visible')
    Reflect.deleteProperty(window, 'matchMedia')
  })
  it('enters Zen Mode after 15s idle while playing, resets idle timer on activity, and never enters while idle, loading, or completed', async () => {
    vi.setSystemTime(new Date('2026-01-01T23:00:00'))
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()
    const platform = new FakePlatformAdapter(false)

    render(<SomiApp soundEngine={soundEngine} platform={platform} />)

    const platter = getPlatter()
    const header = screen.getByRole('banner')
    const dock = screen.getByRole('contentinfo')

    // Idle state: never enters Zen Mode even after 30s
    act(() => {
      vi.advanceTimersByTime(30_000)
    })
    expect(platter).toHaveAttribute('data-status', 'idle')
    expect(header.style.opacity).toBe('1')
    expect(dock.style.opacity).toBe('1')

    // Loading state: never enters Zen Mode
    soundEngine.deferPlay = true
    await user.click(platter)
    expect(platter).toHaveAttribute('data-status', 'loading')
    act(() => {
      vi.advanceTimersByTime(30_000)
    })
    expect(platter).toHaveAttribute('data-status', 'loading')

    // Transition to playing starts the 15s idle countdown
    act(() => {
      soundEngine.emit({ type: 'playing', trackId: 'cloud-forest' })
    })
    expect(platter).toHaveAttribute('data-status', 'playing')
    expect(getBook()).toHaveAttribute('data-status', 'playing')

    // Activity at 10s resets the 15s countdown
    act(() => {
      vi.advanceTimersByTime(10_000)
    })
    expect(platter).toHaveAttribute('data-status', 'playing')

    fireEvent.mouseMove(document)

    // 5s later (15s since play, 5s since activity) must still be awake
    act(() => {
      vi.advanceTimersByTime(5_000)
    })
    expect(platter).toHaveAttribute('data-status', 'playing')

    // 9.999s more (14_999ms since activity) still awake; +1ms enters Zen Mode
    act(() => {
      vi.advanceTimersByTime(9_999)
    })
    expect(platter).toHaveAttribute('data-status', 'playing')

    act(() => {
      vi.advanceTimersByTime(1)
    })

    expect(platter).toHaveAttribute('data-status', 'zen')
    // the desk lamp goes out and the room dims over 1.4s (CSS keyed on data-dim); the night spread keeps glowing
    expect(header.style.opacity).toBe('0.12')
    expect(header).toHaveAttribute('data-dim', 'true')
    expect(dock.style.opacity).toBe('0.12')
    expect(dock).toHaveAttribute('data-dim', 'true')
    expect(document.querySelector('.somi-desk')).toHaveAttribute('data-dim', 'true')
    expect(screen.getByRole('button', { name: '關於 Somi' })).toHaveAttribute('data-dim', 'true')
    expect(getBook()).toHaveAttribute('data-status', 'zen')

    // Completed state: never enters Zen Mode
    await user.click(platter)
    soundEngine.deferPlay = false
    const timerTrigger = screen.getByRole('button', { name: /睡眠計時器/i })
    await user.click(timerTrigger)
    await user.click(screen.getByRole('button', { name: '15 分' }))
    await user.click(screen.getByTestId('overlay-backdrop'))
    await user.click(platter)
    act(() => {
      vi.advanceTimersByTime(15 * 60 * 1000)
    })
    expect(platter).toHaveAttribute('data-status', 'completed')
    act(() => {
      vi.advanceTimersByTime(30_000)
    })
    expect(platter).toHaveAttribute('data-status', 'completed')
  }, 20_000)

  it('pauses Zen Mode countdown while timer or noise panel is open and resumes counting 15s after closing', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()

    render(<SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />)

    const platter = getPlatter()
    await user.click(platter)
    expect(platter).toHaveAttribute('data-status', 'playing')

    // Advance 10s, then open noise panel
    act(() => {
      vi.advanceTimersByTime(10_000)
    })
    await user.click(screen.getByRole('button', { name: '柔和底噪微調' }))
    expect(screen.getByRole('dialog', { name: '柔和底噪微調' })).toBeInTheDocument()

    // Even after 60s with noise panel open, Zen Mode must not engage
    act(() => {
      vi.advanceTimersByTime(60_000)
    })
    expect(platter).toHaveAttribute('data-status', 'playing')

    // Switch to timer panel: still stays awake
    await user.click(screen.getByRole('button', { name: /睡眠計時器/i }))
    expect(screen.getByRole('dialog', { name: '睡眠計時器' })).toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(30_000)
    })
    expect(platter).toHaveAttribute('data-status', 'playing')

    // Close panel -> fresh 15s idle countdown begins
    await user.click(screen.getByTestId('overlay-backdrop'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(14_999)
    })
    expect(platter).toHaveAttribute('data-status', 'playing')

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(platter).toHaveAttribute('data-status', 'zen')
  })

  it('wakes from Zen Mode in 0.6s without pausing on pointer move, keydown, or blank-area click/touch, while a direct tap on the record triggers 1.5s fade pause', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()

    render(<SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />)

    const platter = getPlatter()
    const header = screen.getByRole('banner')
    const dock = screen.getByRole('contentinfo')
    const mainArea = screen.getByRole('main')

    await user.click(platter)

    // 1. Enter Zen -> wake via pointer/mouse move without pausing
    act(() => {
      vi.advanceTimersByTime(15_000)
    })
    expect(platter).toHaveAttribute('data-status', 'zen')

    fireEvent.mouseMove(document)
    expect(platter).toHaveAttribute('data-status', 'playing')
    expect(header.style.opacity).toBe('1')
    expect(header).not.toHaveAttribute('data-dim')
    expect(dock.style.opacity).toBe('1')
    expect(dock).not.toHaveAttribute('data-dim')
    expect(getBook()).toHaveAttribute('data-status', 'playing')
    expect(soundEngine.pauseCalls).toEqual([])

    // 2. Re-enter Zen -> wake via non-shortcut keydown without pausing
    act(() => {
      vi.advanceTimersByTime(15_000)
    })
    expect(platter).toHaveAttribute('data-status', 'zen')

    fireEvent.keyDown(document, { key: 'Shift' })
    expect(platter).toHaveAttribute('data-status', 'playing')
    expect(soundEngine.pauseCalls).toEqual([])

    // 3. Re-enter Zen -> wake via blank-area click & touch without pausing
    act(() => {
      vi.advanceTimersByTime(15_000)
    })
    expect(platter).toHaveAttribute('data-status', 'zen')

    fireEvent.click(mainArea)
    expect(platter).toHaveAttribute('data-status', 'playing')
    expect(soundEngine.pauseCalls).toEqual([])

    act(() => {
      vi.advanceTimersByTime(15_000)
    })
    expect(platter).toHaveAttribute('data-status', 'zen')
    fireEvent.touchStart(mainArea)
    expect(platter).toHaveAttribute('data-status', 'playing')
    expect(soundEngine.pauseCalls).toEqual([])

    // 4. Re-enter Zen -> direct fireEvent.click on the record triggers 1.5s fade pause
    act(() => {
      vi.advanceTimersByTime(15_000)
    })
    expect(platter).toHaveAttribute('data-status', 'zen')

    fireEvent.click(platter)
    expect(soundEngine.pauseCalls).toEqual([{ fadeOutSec: 1.5 }])
    expect(platter).toHaveAttribute('data-status', 'idle')

    // 5. Play again -> re-enter Zen -> user.click on the record triggers 1.5s fade pause
    await user.click(platter)
    act(() => {
      vi.advanceTimersByTime(15_000)
    })
    expect(platter).toHaveAttribute('data-status', 'zen')

    await user.click(platter)
    expect(soundEngine.pauseCalls).toEqual([{ fadeOutSec: 1.5 }, { fadeOutSec: 1.5 }])
    expect(platter).toHaveAttribute('data-status', 'idle')
  })

  it('supports Space (without double-toggle on the focused record), ArrowLeft/ArrowRight track cycling, ArrowUp/ArrowDown ±5% volume, M mute, Z zen toggle, and Escape panel close', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()

    const { container } = render(
      <SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />,
    )

    const rootShell = container.firstElementChild as HTMLElement
    const platter = getPlatter()
    const muteButton = screen.getByRole('button', { name: '靜音' })
    const volumeSlider = screen.getByRole('slider', { name: '主音量' }) as HTMLInputElement

    // Z in idle does NOT enter zen mode
    await user.keyboard('z')
    expect(platter).toHaveAttribute('data-status', 'idle')

    // Space from body starts playback
    await user.keyboard(' ')
    expect(soundEngine.playCalls).toEqual([{ trackId: 'cloud-forest', fadeInSec: 1.5 }])
    expect(platter).toHaveAttribute('data-status', 'playing')

    // Space while the record is focused toggles cleanly once (no double-toggle)
    platter.focus()
    await user.keyboard(' ')
    expect(soundEngine.pauseCalls).toEqual([{ fadeOutSec: 1.5 }])
    expect(platter).toHaveAttribute('data-status', 'idle')

    // Space when another button (mute) is focused activates mute instead of toggling playback
    muteButton.focus()
    await user.keyboard(' ')
    expect(soundEngine.muted).toBe(true)
    expect(soundEngine.playCalls).toHaveLength(1)

    // Unmute with M shortcut (uppercase and lowercase)
    ;(document.activeElement as HTMLElement | null)?.blur?.()
    await user.keyboard('M')
    expect(soundEngine.muted).toBe(false)
    await user.keyboard('m')
    expect(soundEngine.muted).toBe(true)
    await user.keyboard('m')
    expect(soundEngine.muted).toBe(false)

    // ArrowLeft / ArrowRight in idle previews tracks with wrap-around
    expect(rootShell).toHaveAttribute('data-theme-track', 'cloud-forest')
    await user.keyboard('{ArrowLeft}')
    expect(rootShell).toHaveAttribute('data-theme-track', 'starry-paddies')
    await user.keyboard('{ArrowRight}')
    expect(rootShell).toHaveAttribute('data-theme-track', 'cloud-forest')
    expect(soundEngine.switchTrackCalls).toEqual([])

    // Start playing via Space, then ArrowRight / ArrowLeft crossfade
    await user.keyboard(' ')
    expect(platter).toHaveAttribute('data-status', 'playing')
    await user.keyboard('{ArrowRight}')
    expect(rootShell).toHaveAttribute('data-theme-track', 'firefly-creek')
    expect(soundEngine.switchTrackCalls).toEqual([{ trackId: 'firefly-creek', crossfadeSec: 1.5 }])

    // Z toggles into Zen Mode and back to playing
    await user.keyboard('z')
    expect(platter).toHaveAttribute('data-status', 'zen')
    await user.keyboard('Z')
    expect(platter).toHaveAttribute('data-status', 'playing')
    expect(soundEngine.pauseCalls).toHaveLength(1)

    // ArrowUp / ArrowDown adjusts master volume by ±0.05 without floating-point drift, clamped [0, 1]
    expect(volumeSlider.value).toBe('65')
    await user.keyboard('{ArrowUp}')
    expect(soundEngine.masterVolume).toBe(0.7)
    expect(volumeSlider.value).toBe('70')

    await user.keyboard('{ArrowUp}')
    expect(soundEngine.masterVolume).toBe(0.75)
    await user.keyboard('{ArrowDown}')
    expect(soundEngine.masterVolume).toBe(0.7)

    // Clamp at 1.0 and 0.0
    for (let i = 0; i < 8; i += 1) {
      await user.keyboard('{ArrowUp}')
    }
    expect(soundEngine.masterVolume).toBe(1)
    expect(volumeSlider.value).toBe('100')

    for (let i = 0; i < 22; i += 1) {
      await user.keyboard('{ArrowDown}')
    }
    expect(soundEngine.masterVolume).toBe(0)
    expect(volumeSlider.value).toBe('0')

    // ArrowLeft on focused range slider does not cycle track
    const trackBeforeSliderFocus = rootShell.getAttribute('data-theme-track')
    volumeSlider.focus()
    await user.keyboard('{ArrowLeft}')
    expect(rootShell).toHaveAttribute('data-theme-track', trackBeforeSliderFocus!)

    // Open noise panel: Z must not enter zen, Escape closes panel
    await user.click(screen.getByRole('button', { name: '柔和底噪微調' }))
    expect(rootShell).toHaveAttribute('data-active-panel', 'noise')
    await user.keyboard('z')
    expect(platter).toHaveAttribute('data-status', 'playing')
    await user.keyboard('{Escape}')
    expect(rootShell).toHaveAttribute('data-active-panel', 'none')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('holds every decorative animation still while the page is hidden, without pausing the music, and lets it run again on return', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()
    const { container } = render(<SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />)
    const rootShell = container.firstElementChild as HTMLElement
    const platter = getPlatter()

    await user.click(platter)
    expect(rootShell).toHaveAttribute('data-motion', 'live')

    act(() => {
      setDocumentVisibility('hidden')
    })
    expect(rootShell).toHaveAttribute('data-motion', 'still')
    expect(soundEngine.pauseCalls).toEqual([])
    expect(platter).toHaveAttribute('data-status', 'playing')

    act(() => {
      setDocumentVisibility('visible')
    })
    expect(rootShell).toHaveAttribute('data-motion', 'live')
    expect(soundEngine.pauseCalls).toEqual([])
    expect(platter).toHaveAttribute('data-status', 'playing')
  })

  it('starts and rebuilds a hidden desk with rendering paused until the page is visible', () => {
    setDocumentVisibility('hidden')
    render(<SomiApp soundEngine={new FakeSoundEngine()} platform={new FakePlatformAdapter(false)} />)
    const first = getWorld()
    expect(first.options.initialState.motion).toBe('still')
    act(() => {
      first.options.onContext?.(true)
      first.options.onContext?.(false)
    })
    const rebuilt = getWorld()
    expect(rebuilt).not.toBe(first)
    expect(rebuilt.options.initialState.motion).toBe('still')
    act(() => setDocumentVisibility('visible'))
    expect(rebuilt.state.motion).toBe('live')
  })

  it('follows prefers-reduced-motion live: pages swap without folding while it is on, and fold again once it is off', async () => {
    const mediaMock = mockMatchMedia(false)
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()
    const { container } = render(<SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />)
    const rootShell = container.firstElementChild as HTMLElement

    expect(rootShell).toHaveAttribute('data-reduced-motion', 'false')
    await user.click(getPlatter())
    await user.click(getSleeve('螢火溪澗 · Firefly Creek'))
    expect(getBook()).toHaveAttribute('data-phase', 'folding')
    act(() => {
      vi.advanceTimersByTime(PAGE_FOLD_MS)
    })

    act(() => {
      mediaMock.setMatches(true)
    })
    expect(rootShell).toHaveAttribute('data-reduced-motion', 'true')
    await user.click(getSleeve('月光潮汐 · Moon Tide'))
    expect(getBook()).toHaveAttribute('data-phase', 'standing')
    expect(getBook()).toHaveAttribute('data-scene', 'moon-tide')
    // the sleeper keeps its playing state, so the breath guide carries on (as a slow fade rather than a swell)
    expect(getBook()).toHaveAttribute('data-status', 'playing')

    act(() => {
      mediaMock.setMatches(false)
    })
    expect(rootShell).toHaveAttribute('data-reduced-motion', 'false')
    await user.click(getSleeve('竹林夜雨 · Bamboo Rain'))
    expect(getBook()).toHaveAttribute('data-phase', 'folding')
  })

  it('dims the room to 0.12 in Zen and puts the desk lamp out, leaving the book alight', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    render(<SomiApp soundEngine={new FakeSoundEngine()} platform={new FakePlatformAdapter(false)} />)

    const header = screen.getByRole('banner')
    const dock = screen.getByRole('contentinfo')
    expect(header.style.opacity).toBe('1')
    expect(dock.style.opacity).toBe('1')

    await user.click(getPlatter())
    act(() => {
      vi.advanceTimersByTime(15_000)
    })
    expect(header.style.opacity).toBe('0.12')
    expect(dock.style.opacity).toBe('0.12')
    expect(getWorld().state.lamp.on).toBe(false)
    expect(getWorld().state.status).toBe('zen')
  })
})
