import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SomiApp } from './App'
import { FakePlatformAdapter } from './test/fakes/fakePlatformAdapter'
import { FakeSoundEngine } from './test/fakes/fakeSoundEngine'

describe('SomiApp soundscape switching, swipe, and loading states', () => {
  it('renders 3 directly selectable tracks and previews theme in idle without starting playback', async () => {
    vi.setSystemTime(new Date('2026-01-01T23:00:00'))
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()
    const platform = new FakePlatformAdapter(false)

    const { container } = render(
      <SomiApp soundEngine={soundEngine} platform={platform} />,
    )

    const rootShell = container.firstElementChild as HTMLElement
    expect(rootShell).toHaveAttribute('data-theme-track', 'deep-mist')

    const deepMistBtn = screen.getByRole('button', { name: /深夜微霧.*Deep Mist/i })
    const slowTideBtn = screen.getByRole('button', { name: /緩慢潮汐.*Slow Tide/i })
    const quietRainBtn = screen.getByRole('button', { name: /窗邊微雨.*Quiet Rain/i })

    expect(quietRainBtn).toBeEnabled()

    expect(deepMistBtn).toHaveAttribute('aria-pressed', 'true')
    expect(slowTideBtn).toHaveAttribute('aria-pressed', 'false')
    expect(quietRainBtn).toHaveAttribute('aria-pressed', 'false')

    await user.click(slowTideBtn)

    expect(rootShell).toHaveAttribute('data-theme-track', 'slow-tide')
    expect(slowTideBtn).toHaveAttribute('aria-pressed', 'true')
    expect(deepMistBtn).toHaveAttribute('aria-pressed', 'false')
    expect(slowTideBtn.style.color).toContain('rgb(123, 140, 222)')
    expect(soundEngine.playCalls).toEqual([])
    expect(soundEngine.switchTrackCalls).toEqual([])

    const orbButton = screen.getByRole('button', { name: /輕觸光球開始陪伴/i })
    expect(orbButton).toHaveAttribute('data-status', 'idle')

    await user.click(orbButton)
    expect(soundEngine.playCalls).toEqual([{ trackId: 'slow-tide', fadeInSec: 1.5 }])
    expect(container.innerHTML.toLowerCase()).not.toContain('#ffffff')
  })

  it('calls switchTrack with 1.5s crossfade and updates theme when switching tracks during playback', async () => {
    vi.setSystemTime(new Date('2026-01-01T23:00:00'))
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()
    const platform = new FakePlatformAdapter(false)

    const { container } = render(
      <SomiApp soundEngine={soundEngine} platform={platform} />,
    )

    const rootShell = container.firstElementChild as HTMLElement
    const orbButton = screen.getByRole('button', { name: /輕觸光球開始陪伴/i })

    await user.click(orbButton)
    expect(orbButton).toHaveAttribute('data-status', 'playing')
    expect(screen.getByText('深夜微霧 · Deep Mist')).toBeInTheDocument()

    const slowTideBtn = screen.getByRole('button', { name: /緩慢潮汐.*Slow Tide/i })
    await user.click(slowTideBtn)

    expect(soundEngine.switchTrackCalls).toEqual([{ trackId: 'slow-tide', crossfadeSec: 1.5 }])
    expect(rootShell).toHaveAttribute('data-theme-track', 'slow-tide')
    expect(screen.getByText('緩慢潮汐 · Slow Tide')).toBeInTheDocument()
    expect(orbButton).toHaveAttribute('data-status', 'playing')

    // Clicking the already active capsule should not trigger a redundant crossfade
    await user.click(slowTideBtn)
    expect(soundEngine.switchTrackCalls).toHaveLength(1)

    const quietRainBtn = screen.getByRole('button', { name: /窗邊微雨.*Quiet Rain/i })
    await user.click(quietRainBtn)

    expect(soundEngine.switchTrackCalls).toEqual([
      { trackId: 'slow-tide', crossfadeSec: 1.5 },
      { trackId: 'quiet-rain', crossfadeSec: 1.5 },
    ])
    expect(rootShell).toHaveAttribute('data-theme-track', 'quiet-rain')
    expect(quietRainBtn.style.color).toContain('rgb(127, 169, 155)')
    expect(screen.getByText('窗邊微雨 · Quiet Rain')).toBeInTheDocument()
  })

  it('cycles tracks on >=48px horizontal orb swipe without triggering pause, returns short drags without toggling, and updates track selection', async () => {
    vi.setSystemTime(new Date('2026-01-01T23:00:00'))
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()
    const platform = new FakePlatformAdapter(false)

    const { container } = render(
      <SomiApp soundEngine={soundEngine} platform={platform} />,
    )

    const rootShell = container.firstElementChild as HTMLElement
    const orbButton = screen.getByRole('button', { name: /輕觸光球開始陪伴/i })

    await user.click(orbButton)
    expect(orbButton).toHaveAttribute('data-status', 'playing')

    // Swipe left (-60px) -> deep-mist -> slow-tide, trailing click must NOT pause
    fireEvent.pointerDown(orbButton, { isPrimary: true, clientX: 220, clientY: 200, pointerId: 1 })
    fireEvent.pointerMove(orbButton, { clientX: 196, clientY: 202, pointerId: 1 })
    expect(Number.parseFloat(orbButton.style.getPropertyValue('--somi-drag-angle'))).toBeCloseTo(-7.2)
    fireEvent.pointerUp(orbButton, { clientX: 160, clientY: 205, pointerId: 1 })
    fireEvent.click(orbButton, { detail: 1 })

    expect(rootShell).toHaveAttribute('data-theme-track', 'slow-tide')
    expect(soundEngine.switchTrackCalls).toEqual([{ trackId: 'slow-tide', crossfadeSec: 1.5 }])
    expect(soundEngine.pauseCalls).toEqual([])
    expect(orbButton).toHaveAttribute('data-status', 'playing')

    expect(container.querySelector('[data-track-id="slow-tide"]')).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('[data-track-id="deep-mist"]')).toHaveAttribute('aria-pressed', 'false')
    expect(orbButton.style.getPropertyValue('--somi-drag-angle')).toBe('')
    expect(orbButton.style.getPropertyValue('--somi-track-angle')).toBe('-120deg')

    // Swipe left twice more: slow-tide -> quiet-rain -> deep-mist (wrap around)
    fireEvent.pointerDown(orbButton, { isPrimary: true, clientX: 220, clientY: 200, pointerId: 1 })
    fireEvent.pointerUp(orbButton, { clientX: 160, clientY: 200, pointerId: 1 })
    fireEvent.click(orbButton, { detail: 1 })
    expect(rootShell).toHaveAttribute('data-theme-track', 'quiet-rain')

    fireEvent.pointerDown(orbButton, { isPrimary: true, clientX: 220, clientY: 200, pointerId: 1 })
    fireEvent.pointerUp(orbButton, { clientX: 160, clientY: 200, pointerId: 1 })
    fireEvent.click(orbButton, { detail: 1 })
    expect(rootShell).toHaveAttribute('data-theme-track', 'deep-mist')

    // Touch swipe right (+64px) -> deep-mist -> quiet-rain (backward wrap), trailing click suppressed
    fireEvent.touchStart(orbButton, {
      touches: [{ clientX: 100, clientY: 200 }],
      changedTouches: [{ clientX: 100, clientY: 200 }],
    })
    fireEvent.touchEnd(orbButton, {
      changedTouches: [{ clientX: 164, clientY: 210 }],
    })
    fireEvent.click(orbButton, { detail: 1 })

    expect(rootShell).toHaveAttribute('data-theme-track', 'quiet-rain')
    expect(soundEngine.pauseCalls).toEqual([])

    const switchCountBeforeSmallDrag = soundEngine.switchTrackCalls.length

    // The short drag settles without switching tracks or pausing playback
    fireEvent.pointerDown(orbButton, { isPrimary: true, clientX: 200, clientY: 200, pointerId: 2 })
    fireEvent.pointerUp(orbButton, { clientX: 153, clientY: 200, pointerId: 2 })
    fireEvent.click(orbButton, { detail: 1 })

    expect(soundEngine.switchTrackCalls).toHaveLength(switchCountBeforeSmallDrag)
    expect(rootShell).toHaveAttribute('data-theme-track', 'quiet-rain')
    expect(soundEngine.pauseCalls).toEqual([])
    expect(orbButton).toHaveAttribute('data-status', 'playing')

    // Vertical-dominant gesture (|dx|=60, |dy|=90) does NOT switch tracks
    fireEvent.pointerDown(orbButton, { isPrimary: true, clientX: 200, clientY: 120, pointerId: 3 })
    fireEvent.pointerUp(orbButton, { clientX: 140, clientY: 210, pointerId: 3 })
    expect(rootShell).toHaveAttribute('data-theme-track', 'quiet-rain')

    await user.click(orbButton)
    expect(soundEngine.pauseCalls).toEqual([{ fadeOutSec: 1.5 }])
    expect(orbButton).toHaveAttribute('data-status', 'idle')

    // Horizontal swipe in idle previews theme without starting playback
    fireEvent.pointerDown(orbButton, { isPrimary: true, clientX: 220, clientY: 200, pointerId: 4 })
    fireEvent.pointerUp(orbButton, { clientX: 160, clientY: 200, pointerId: 4 })
    fireEvent.click(orbButton, { detail: 1 })
    expect(rootShell).toHaveAttribute('data-theme-track', 'deep-mist')
    expect(soundEngine.playCalls).toHaveLength(1)
  })

  it('shows concentric outer ripple during deferred loading and transitions smoothly to playing', async () => {
    vi.setSystemTime(new Date('2026-01-01T23:00:00'))
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()
    soundEngine.deferPlay = true
    const platform = new FakePlatformAdapter(false)

    const { container } = render(
      <SomiApp soundEngine={soundEngine} platform={platform} />,
    )

    const rootShell = container.firstElementChild as HTMLElement
    const orbButton = screen.getByRole('button', { name: /輕觸光球開始陪伴/i })

    await user.click(orbButton)

    expect(orbButton).toHaveAttribute('data-status', 'loading')
    expect(screen.getByText('正在輕輕鋪陳夜色…')).toBeInTheDocument()
    const ripple = screen.getByTestId('orb-loading-ripple')
    expect(ripple.querySelectorAll('.orb-loading-ripple').length).toBeGreaterThanOrEqual(2)
    expect(container.innerHTML).not.toContain('animate-spin')

    act(() => {
      soundEngine.emit({ type: 'loading', trackId: 'deep-mist', progress: 0.5 })
      soundEngine.emit({ type: 'ready', trackId: 'deep-mist' })
    })
    expect(orbButton).toHaveAttribute('data-status', 'loading')

    act(() => {
      soundEngine.emit({ type: 'playing', trackId: 'deep-mist' })
    })

    expect(orbButton).toHaveAttribute('data-status', 'playing')
    expect(screen.queryByTestId('orb-loading-ripple')).not.toBeInTheDocument()
    expect(orbButton.querySelector('[data-eyes]')).toHaveAttribute('data-eyes', 'closed')
    expect(screen.getByText('深夜微霧 · Deep Mist')).toBeInTheDocument()

    // Switching tracks while deferred emits loading ripple and resolves to playing
    const slowTideBtn = screen.getByRole('button', { name: /緩慢潮汐.*Slow Tide/i })
    await user.click(slowTideBtn)

    expect(soundEngine.switchTrackCalls).toEqual([{ trackId: 'slow-tide', crossfadeSec: 1.5 }])
    expect(rootShell).toHaveAttribute('data-theme-track', 'slow-tide')
    expect(orbButton).toHaveAttribute('data-status', 'loading')
    expect(screen.getByTestId('orb-loading-ripple')).toBeInTheDocument()

    act(() => {
      soundEngine.emit({ type: 'playing', trackId: 'slow-tide' })
    })

    expect(orbButton).toHaveAttribute('data-status', 'playing')
    expect(screen.queryByTestId('orb-loading-ripple')).not.toBeInTheDocument()
    expect(screen.getByText('緩慢潮汐 · Slow Tide')).toBeInTheDocument()

    // Cancelling during a deferred load returns cleanly to idle
    const quietRainBtn = screen.getByRole('button', { name: /窗邊微雨.*Quiet Rain/i })
    await user.click(quietRainBtn)
    expect(orbButton).toHaveAttribute('data-status', 'loading')

    await user.click(orbButton)
    expect(soundEngine.pauseCalls).toEqual([{ fadeOutSec: 1.5 }])
    expect(orbButton).toHaveAttribute('data-status', 'idle')
  })

  it('crossfades stacked gradient layers on both Ambient Aura and Breathing Orb (outer + core) via 1.2s GSAP power3.inOut, and uses gentle 0.4s opacity fade under reduced motion', async () => {
    vi.setSystemTime(new Date('2026-01-01T23:00:00'))
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()
    const platform = new FakePlatformAdapter(false)

    const { container } = render(
      <SomiApp soundEngine={soundEngine} platform={platform} />,
    )

    const ambientAura = screen.getByTestId('ambient-aura')
    const orbButton = screen.getByRole('button', { name: /輕觸光球開始陪伴/i })

    const getLayerOpacities = (selector: string) => ({
      deepMist: Number.parseFloat(
        (container.querySelector(`${selector}[data-track-layer="deep-mist"]`) as HTMLElement).style
          .opacity,
      ),
      slowTide: Number.parseFloat(
        (container.querySelector(`${selector}[data-track-layer="slow-tide"]`) as HTMLElement).style
          .opacity,
      ),
      quietRain: Number.parseFloat(
        (container.querySelector(`${selector}[data-track-layer="quiet-rain"]`) as HTMLElement).style
          .opacity,
      ),
    })

    // Initial state: 3 stacked layers per target (ambient aura, orb outer, orb core)
    expect(ambientAura.querySelectorAll('[data-aura-layer]')).toHaveLength(3)
    expect(orbButton.querySelectorAll('[data-orb-outer-layer]')).toHaveLength(3)
    expect(orbButton.querySelectorAll('[data-orb-core-layer]')).toHaveLength(3)

    for (const selector of ['[data-aura-layer]', '[data-orb-outer-layer]', '[data-orb-core-layer]']) {
      const initial = getLayerOpacities(selector)
      expect(initial.deepMist).toBeCloseTo(1, 3)
      expect(initial.slowTide).toBeCloseTo(0, 3)
      expect(initial.quietRain).toBeCloseTo(0, 3)
    }

    // Switch to Slow Tide: smooth 1.2s power3.inOut crossfade on aura, orb outer, and orb core
    await user.click(screen.getByRole('button', { name: /緩慢潮汐.*Slow Tide/i }))

    for (const selector of ['[data-aura-layer]', '[data-orb-outer-layer]', '[data-orb-core-layer]']) {
      const atStart = getLayerOpacities(selector)
      expect(atStart.deepMist).toBeGreaterThan(0.95)
      expect(atStart.slowTide).toBeLessThan(0.05)
    }

    act(() => {
      vi.advanceTimersByTime(600)
    })

    for (const selector of ['[data-aura-layer]', '[data-orb-outer-layer]', '[data-orb-core-layer]']) {
      const atMid = getLayerOpacities(selector)
      expect(atMid.deepMist).toBeGreaterThan(0.3)
      expect(atMid.deepMist).toBeLessThan(0.7)
      expect(atMid.slowTide).toBeGreaterThan(0.3)
      expect(atMid.slowTide).toBeLessThan(0.7)
    }

    act(() => {
      vi.advanceTimersByTime(600)
    })

    for (const selector of ['[data-aura-layer]', '[data-orb-outer-layer]', '[data-orb-core-layer]']) {
      const atEnd = getLayerOpacities(selector)
      expect(atEnd.deepMist).toBeCloseTo(0, 2)
      expect(atEnd.slowTide).toBeCloseTo(1, 2)
      expect(atEnd.quietRain).toBeCloseTo(0, 2)
    }

    // Reduced motion: short 0.4s opacity fade without scale/translate
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: (query: string) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => true,
      }),
    })

    try {
      const reducedRender = render(
        <SomiApp soundEngine={new FakeSoundEngine()} platform={new FakePlatformAdapter(false)} />,
      )
      const reducedContainer = reducedRender.container
      const quietRainButtons = reducedRender.getAllByRole('button', { name: /窗邊微雨.*Quiet Rain/i })
      await user.click(quietRainButtons[quietRainButtons.length - 1])

      act(() => {
        vi.advanceTimersByTime(400)
      })

      for (const selector of ['[data-aura-layer]', '[data-orb-outer-layer]', '[data-orb-core-layer]']) {
        const layer = reducedContainer.querySelector(
          `${selector}[data-track-layer="quiet-rain"]`,
        ) as HTMLElement
        expect(Number.parseFloat(layer.style.opacity)).toBeCloseTo(1, 2)
        expect(layer.style.transform).toBe('')
      }
    } finally {
      Reflect.deleteProperty(window, 'matchMedia')
    }
  })
})
