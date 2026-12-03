import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import gsap from 'gsap'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SomiApp } from './App'
import { FakePlatformAdapter } from './test/fakes/fakePlatformAdapter'
import { FakeSoundEngine } from './test/fakes/fakeSoundEngine'

function parseScaleFromTransform(transform: string): number {
  const match = transform.match(/scale\(([^,)]+)/)
  return match ? Number.parseFloat(match[1]) : 1
}

function parseTranslateYFromTransform(transform: string): number {
  const match = transform.match(/translate(?:3d)?\([^,]+,\s*([-\d.]+)px/)
  return match ? Number.parseFloat(match[1]) : 0
}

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
    gsap.globalTimeline.resume()
    Reflect.deleteProperty(window, 'matchMedia')
  })
  it('enters Zen Mode after 15s idle while playing, resets idle timer on activity, and never enters while idle, loading, or completed', async () => {
    vi.setSystemTime(new Date('2026-01-01T23:00:00'))
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()
    const platform = new FakePlatformAdapter(false)

    render(<SomiApp soundEngine={soundEngine} platform={platform} />)

    const orbButton = screen.getByRole('button', { name: /輕觸光球開始陪伴/i })
    const header = screen.getByRole('banner')
    const dock = screen.getByRole('contentinfo')

    // Idle state: never enters Zen Mode even after 30s
    act(() => {
      vi.advanceTimersByTime(30_000)
    })
    expect(orbButton).toHaveAttribute('data-status', 'idle')
    expect(header.style.opacity).toBe('1')
    expect(dock.style.opacity).toBe('1')

    // Loading state: never enters Zen Mode
    soundEngine.deferPlay = true
    await user.click(orbButton)
    expect(orbButton).toHaveAttribute('data-status', 'loading')
    act(() => {
      vi.advanceTimersByTime(30_000)
    })
    expect(orbButton).toHaveAttribute('data-status', 'loading')

    // Transition to playing starts the 15s idle countdown
    act(() => {
      soundEngine.emit({ type: 'playing', trackId: 'deep-mist' })
    })
    expect(orbButton).toHaveAttribute('data-status', 'playing')
    expect(orbButton.querySelector('[data-eyes]')).toHaveAttribute('data-eyes', 'closed')

    // Activity at 10s resets the 15s countdown
    act(() => {
      vi.advanceTimersByTime(10_000)
    })
    expect(orbButton).toHaveAttribute('data-status', 'playing')

    fireEvent.mouseMove(document)

    // 5s later (15s since play, 5s since activity) must still be awake
    act(() => {
      vi.advanceTimersByTime(5_000)
    })
    expect(orbButton).toHaveAttribute('data-status', 'playing')

    // 9.999s more (14_999ms since activity) still awake; +1ms enters Zen Mode
    act(() => {
      vi.advanceTimersByTime(9_999)
    })
    expect(orbButton).toHaveAttribute('data-status', 'playing')

    act(() => {
      vi.advanceTimersByTime(1)
    })

    expect(orbButton).toHaveAttribute('data-status', 'zen')
    expect(header.style.opacity).toBe('0.12')
    expect(header.className).toContain('duration-[1400ms]')
    expect(dock.style.opacity).toBe('0.12')
    expect(dock.className).toContain('duration-[1400ms]')
    const eyes = orbButton.querySelector('[data-eyes]') as SVGElement
    expect(eyes).toHaveAttribute('data-eyes', 'hidden')
    expect(eyes.style.opacity).toBe('0')

    // Completed state: never enters Zen Mode
    await user.click(orbButton)
    soundEngine.deferPlay = false
    const timerTrigger = screen.getByRole('button', { name: /睡眠計時器/i })
    await user.click(timerTrigger)
    await user.click(screen.getByRole('button', { name: '15 分' }))
    await user.click(screen.getByTestId('overlay-backdrop'))
    await user.click(orbButton)
    act(() => {
      vi.advanceTimersByTime(15 * 60 * 1000)
    })
    expect(orbButton).toHaveAttribute('data-status', 'completed')
    act(() => {
      vi.advanceTimersByTime(30_000)
    })
    expect(orbButton).toHaveAttribute('data-status', 'completed')
  }, 20_000)

  it('pauses Zen Mode countdown while timer or noise panel is open and resumes counting 15s after closing', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()

    render(<SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />)

    const orbButton = screen.getByRole('button', { name: /輕觸光球開始陪伴/i })
    await user.click(orbButton)
    expect(orbButton).toHaveAttribute('data-status', 'playing')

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
    expect(orbButton).toHaveAttribute('data-status', 'playing')

    // Switch to timer panel: still stays awake
    await user.click(screen.getByRole('button', { name: /睡眠計時器/i }))
    expect(screen.getByRole('dialog', { name: '睡眠計時器' })).toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(30_000)
    })
    expect(orbButton).toHaveAttribute('data-status', 'playing')

    // Close panel -> fresh 15s idle countdown begins
    await user.click(screen.getByTestId('overlay-backdrop'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(14_999)
    })
    expect(orbButton).toHaveAttribute('data-status', 'playing')

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(orbButton).toHaveAttribute('data-status', 'zen')
  })

  it('wakes from Zen Mode in 0.6s without pausing on pointer move, keydown, or blank-area click/touch, while direct orb click triggers 1.5s fade pause', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()

    render(<SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />)

    const orbButton = screen.getByRole('button', { name: /輕觸光球開始陪伴/i })
    const header = screen.getByRole('banner')
    const dock = screen.getByRole('contentinfo')
    const mainArea = screen.getByRole('main')

    await user.click(orbButton)

    // 1. Enter Zen -> wake via pointer/mouse move without pausing
    act(() => {
      vi.advanceTimersByTime(15_000)
    })
    expect(orbButton).toHaveAttribute('data-status', 'zen')

    fireEvent.mouseMove(document)
    expect(orbButton).toHaveAttribute('data-status', 'playing')
    expect(header.style.opacity).toBe('1')
    expect(header.className).toContain('duration-[600ms]')
    expect(dock.style.opacity).toBe('1')
    expect(dock.className).toContain('duration-[600ms]')
    expect(orbButton.querySelector('[data-eyes]')).toHaveAttribute('data-eyes', 'closed')
    expect(soundEngine.pauseCalls).toEqual([])

    // 2. Re-enter Zen -> wake via non-shortcut keydown without pausing
    act(() => {
      vi.advanceTimersByTime(15_000)
    })
    expect(orbButton).toHaveAttribute('data-status', 'zen')

    fireEvent.keyDown(document, { key: 'Shift' })
    expect(orbButton).toHaveAttribute('data-status', 'playing')
    expect(soundEngine.pauseCalls).toEqual([])

    // 3. Re-enter Zen -> wake via blank-area click & touch without pausing
    act(() => {
      vi.advanceTimersByTime(15_000)
    })
    expect(orbButton).toHaveAttribute('data-status', 'zen')

    fireEvent.click(mainArea)
    expect(orbButton).toHaveAttribute('data-status', 'playing')
    expect(soundEngine.pauseCalls).toEqual([])

    act(() => {
      vi.advanceTimersByTime(15_000)
    })
    expect(orbButton).toHaveAttribute('data-status', 'zen')
    fireEvent.touchStart(mainArea)
    expect(orbButton).toHaveAttribute('data-status', 'playing')
    expect(soundEngine.pauseCalls).toEqual([])

    // 4. Re-enter Zen -> direct fireEvent.click on orb triggers 1.5s fade pause
    act(() => {
      vi.advanceTimersByTime(15_000)
    })
    expect(orbButton).toHaveAttribute('data-status', 'zen')

    fireEvent.click(orbButton)
    expect(soundEngine.pauseCalls).toEqual([{ fadeOutSec: 1.5 }])
    expect(orbButton).toHaveAttribute('data-status', 'idle')

    // 5. Play again -> re-enter Zen -> user.click on orb triggers 1.5s fade pause
    await user.click(orbButton)
    act(() => {
      vi.advanceTimersByTime(15_000)
    })
    expect(orbButton).toHaveAttribute('data-status', 'zen')

    await user.click(orbButton)
    expect(soundEngine.pauseCalls).toEqual([{ fadeOutSec: 1.5 }, { fadeOutSec: 1.5 }])
    expect(orbButton).toHaveAttribute('data-status', 'idle')
  })

  it('supports Space (without double-toggle on focused orb), ArrowLeft/ArrowRight track cycling, ArrowUp/ArrowDown ±5% volume, M mute, Z zen toggle, and Escape panel close', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()

    const { container } = render(
      <SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />,
    )

    const rootShell = container.firstElementChild as HTMLElement
    const orbButton = screen.getByRole('button', { name: /輕觸光球開始陪伴/i })
    const muteButton = screen.getByRole('button', { name: '靜音' })
    const volumeSlider = screen.getByRole('slider', { name: '主音量' }) as HTMLInputElement

    // Z in idle does NOT enter zen mode
    await user.keyboard('z')
    expect(orbButton).toHaveAttribute('data-status', 'idle')

    // Space from body starts playback
    await user.keyboard(' ')
    expect(soundEngine.playCalls).toEqual([{ trackId: 'deep-mist', fadeInSec: 1.5 }])
    expect(orbButton).toHaveAttribute('data-status', 'playing')

    // Space while orbButton is focused toggles cleanly once (no double-toggle)
    orbButton.focus()
    await user.keyboard(' ')
    expect(soundEngine.pauseCalls).toEqual([{ fadeOutSec: 1.5 }])
    expect(orbButton).toHaveAttribute('data-status', 'idle')

    // Space when a non-orb button (mute) is focused activates mute instead of toggling playback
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
    expect(rootShell).toHaveAttribute('data-theme-track', 'deep-mist')
    await user.keyboard('{ArrowLeft}')
    expect(rootShell).toHaveAttribute('data-theme-track', 'quiet-rain')
    await user.keyboard('{ArrowRight}')
    expect(rootShell).toHaveAttribute('data-theme-track', 'deep-mist')
    expect(soundEngine.switchTrackCalls).toEqual([])

    // Start playing via Space, then ArrowRight / ArrowLeft crossfade
    await user.keyboard(' ')
    expect(orbButton).toHaveAttribute('data-status', 'playing')
    await user.keyboard('{ArrowRight}')
    expect(rootShell).toHaveAttribute('data-theme-track', 'slow-tide')
    expect(soundEngine.switchTrackCalls).toEqual([{ trackId: 'slow-tide', crossfadeSec: 1.5 }])

    // Z toggles into Zen Mode and back to playing
    await user.keyboard('z')
    expect(orbButton).toHaveAttribute('data-status', 'zen')
    await user.keyboard('Z')
    expect(orbButton).toHaveAttribute('data-status', 'playing')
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
    expect(orbButton).toHaveAttribute('data-status', 'playing')
    await user.keyboard('{Escape}')
    expect(rootShell).toHaveAttribute('data-active-panel', 'none')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('pauses gsap.globalTimeline on visibilitychange hidden without pausing SoundEngine and resumes on visible', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()

    render(<SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />)

    const orbButton = screen.getByRole('button', { name: /輕觸光球開始陪伴/i })
    const orbCore = screen.getByTestId('orb-core')

    await user.click(orbButton)
    expect(gsap.globalTimeline.paused()).toBe(false)

    act(() => {
      vi.advanceTimersByTime(2_000)
    })
    const scaleBeforeHide = parseScaleFromTransform(orbCore.style.transform)
    expect(scaleBeforeHide).toBeGreaterThan(1.01)

    act(() => {
      setDocumentVisibility('hidden')
    })
    expect(gsap.globalTimeline.paused()).toBe(true)
    expect(soundEngine.pauseCalls).toEqual([])
    expect(orbButton).toHaveAttribute('data-status', 'playing')

    act(() => {
      vi.advanceTimersByTime(2_000)
    })
    expect(parseScaleFromTransform(orbCore.style.transform)).toBeCloseTo(scaleBeforeHide, 4)

    act(() => {
      setDocumentVisibility('visible')
    })
    expect(gsap.globalTimeline.paused()).toBe(false)
    expect(soundEngine.pauseCalls).toEqual([])
    expect(orbButton).toHaveAttribute('data-status', 'playing')

    act(() => {
      vi.advanceTimersByTime(2_000)
    })
    expect(parseScaleFromTransform(orbCore.style.transform)).toBeCloseTo(1.07, 2)
  })

  it('uses slow 0.85-1 opacity pulse instead of scale and reduced loading ripple when prefers-reduced-motion is initially active', async () => {
    mockMatchMedia(true)
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()
    soundEngine.deferPlay = true

    const { container } = render(
      <SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />,
    )

    const rootShell = container.firstElementChild as HTMLElement
    const orbButton = screen.getByRole('button', { name: /輕觸光球開始陪伴/i })
    const orbCore = screen.getByTestId('orb-core')

    expect(rootShell).toHaveAttribute('data-reduced-motion', 'true')
    expect(orbButton).toHaveAttribute('data-reduced-motion', 'true')

    // Loading ripple uses reduced-motion opacity pulse class without scale spread
    await user.click(orbButton)
    const rippleContainer = screen.getByTestId('orb-loading-ripple')
    const ripples = rippleContainer.querySelectorAll('.orb-loading-ripple')
    expect(ripples.length).toBeGreaterThanOrEqual(2)
    for (const ripple of ripples) {
      expect(ripple.className).toContain('orb-loading-ripple--reduced')
    }

    // Playing uses 0.85 <-> 1 opacity pulse while scale stays 1
    act(() => {
      soundEngine.emit({ type: 'playing', trackId: 'deep-mist' })
    })
    expect(parseScaleFromTransform(orbCore.style.transform)).toBeCloseTo(1, 3)
    expect(Number.parseFloat(orbCore.style.opacity)).toBeCloseTo(1, 2)

    act(() => {
      vi.advanceTimersByTime(4_000)
    })
    expect(parseScaleFromTransform(orbCore.style.transform)).toBeCloseTo(1, 3)
    expect(Number.parseFloat(orbCore.style.opacity)).toBeCloseTo(0.85, 2)

    act(() => {
      vi.advanceTimersByTime(6_000)
    })
    expect(parseScaleFromTransform(orbCore.style.transform)).toBeCloseTo(1, 3)
    expect(Number.parseFloat(orbCore.style.opacity)).toBeCloseTo(1, 2)
  })

  it('responds dynamically to matchMedia prefers-reduced-motion change events while playing', async () => {
    const mediaMock = mockMatchMedia(false)
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()

    const { container } = render(
      <SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />,
    )

    const rootShell = container.firstElementChild as HTMLElement
    const orbButton = screen.getByRole('button', { name: /輕觸光球開始陪伴/i })
    const orbCore = screen.getByTestId('orb-core')

    expect(rootShell).toHaveAttribute('data-reduced-motion', 'false')
    expect(orbButton).toHaveAttribute('data-reduced-motion', 'false')

    await user.click(orbButton)
    act(() => {
      vi.advanceTimersByTime(2_000)
    })
    expect(parseScaleFromTransform(orbCore.style.transform)).toBeGreaterThan(1.01)

    // Switch OS reduced-motion preference ON while playing
    act(() => {
      mediaMock.setMatches(true)
    })
    expect(rootShell).toHaveAttribute('data-reduced-motion', 'true')
    expect(orbButton).toHaveAttribute('data-reduced-motion', 'true')
    expect(parseScaleFromTransform(orbCore.style.transform)).toBeCloseTo(1, 3)

    act(() => {
      vi.advanceTimersByTime(4_000)
    })
    expect(parseScaleFromTransform(orbCore.style.transform)).toBeCloseTo(1, 3)
    expect(Number.parseFloat(orbCore.style.opacity)).toBeCloseTo(0.85, 2)

    // Switch OS reduced-motion preference OFF again -> resumes scale breathing
    act(() => {
      mediaMock.setMatches(false)
    })
    expect(rootShell).toHaveAttribute('data-reduced-motion', 'false')
    act(() => {
      vi.advanceTimersByTime(4_000)
    })
    expect(parseScaleFromTransform(orbCore.style.transform)).toBeCloseTo(1.07, 2)
  })

  it('animates initial entrance on mount (0.8s power2.out y:12->0, opacity:0->1) without blocking Zen Mode opacity and skips when reduced-motion is active', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()

    const { container, unmount } = render(
      <SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />,
    )

    const header = screen.getByRole('banner')
    const dock = screen.getByRole('contentinfo')
    const entranceGroups = Array.from(
      container.querySelectorAll<HTMLElement>('[data-entrance-group]'),
    )
    expect(entranceGroups.length).toBeGreaterThanOrEqual(3)

    // Header & Dock wrappers keep opacity: 1 while inner entrance groups start at opacity 0, y 12
    expect(header.style.opacity).toBe('1')
    expect(dock.style.opacity).toBe('1')
    for (const el of entranceGroups) {
      expect(Number.parseFloat(el.style.opacity)).toBeCloseTo(0, 2)
      expect(parseTranslateYFromTransform(el.style.transform)).toBeCloseTo(12, 1)
    }

    act(() => {
      vi.advanceTimersByTime(400)
    })

    for (const el of entranceGroups) {
      const midOpacity = Number.parseFloat(el.style.opacity)
      const midY = parseTranslateYFromTransform(el.style.transform)
      expect(midOpacity).toBeGreaterThan(0.3)
      expect(midOpacity).toBeLessThan(0.95)
      expect(midY).toBeGreaterThan(0.5)
      expect(midY).toBeLessThan(10)
    }

    act(() => {
      vi.advanceTimersByTime(400)
    })

    for (const el of entranceGroups) {
      expect(el.style.opacity === '' ? 1 : Number.parseFloat(el.style.opacity)).toBeCloseTo(1, 2)
      expect(parseTranslateYFromTransform(el.style.transform)).toBeCloseTo(0, 2)
    }

    // Zen Mode still dims header & dock to 0.12 cleanly after entrance settles
    await user.click(screen.getByRole('button', { name: /輕觸光球開始陪伴/i }))
    act(() => {
      vi.advanceTimersByTime(15_000)
    })
    expect(header.style.opacity).toBe('0.12')
    expect(dock.style.opacity).toBe('0.12')

    unmount()

    // Reduced motion skips initial entrance y/opacity animation
    mockMatchMedia(true)
    const reducedRender = render(
      <SomiApp soundEngine={new FakeSoundEngine()} platform={new FakePlatformAdapter(false)} />,
    )
    const reducedGroups = Array.from(
      reducedRender.container.querySelectorAll<HTMLElement>('[data-entrance-group]'),
    )
    expect(reducedGroups.length).toBeGreaterThanOrEqual(3)
    for (const el of reducedGroups) {
      expect(el.style.opacity).toBe('')
      expect(el.style.transform).toBe('')
    }
  })
})
