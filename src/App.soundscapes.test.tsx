import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SomiApp } from './App'
import { PAGE_FOLD_MS } from './scene3d/timings'
import { FakePlatformAdapter } from './test/fakes/fakePlatformAdapter'
import { FakeSoundEngine } from './test/fakes/fakeSoundEngine'
import { getBook, getPlatter, getSleeve, getWorld } from './test/somiQueries'

const RECORDS = [
  '雲海檜林 · Cloud Forest',
  '螢火溪澗 · Firefly Creek',
  '月光潮汐 · Moon Tide',
  '竹林夜雨 · Bamboo Rain',
  '稻田星夜 · Starry Paddies',
]

function setup() {
  const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
  const soundEngine = new FakeSoundEngine()
  const { container } = render(<SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />)
  const rootShell = container.firstElementChild as HTMLElement
  return { user, soundEngine, container, rootShell }
}

function swipe(target: HTMLElement, fromX: number, toX: number, pointerId: number, toY = 200) {
  fireEvent.pointerDown(target, { isPrimary: true, clientX: fromX, clientY: 200, pointerId, button: 0 })
  fireEvent.pointerMove(target, { clientX: (fromX + toX) / 2, clientY: 201, pointerId })
  fireEvent.pointerUp(target, { clientX: toX, clientY: toY, pointerId })
  fireEvent.click(target, { detail: 1 })
}

describe('SomiApp records: the crate, the platter and the pop-up book', () => {
  it('offers five records in the crate; choosing one in idle swaps the record and turns the page without playing', async () => {
    const { user, soundEngine, container, rootShell } = setup()

    expect(rootShell).toHaveAttribute('data-theme-track', 'cloud-forest')
    const sleeves = RECORDS.map(getSleeve)
    expect(sleeves.map((s) => s.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false', 'false', 'false'])

    await user.click(getSleeve('月光潮汐 · Moon Tide'))

    expect(rootShell).toHaveAttribute('data-theme-track', 'moon-tide')
    expect(getSleeve('月光潮汐 · Moon Tide')).toHaveAttribute('aria-pressed', 'true')
    expect(getSleeve('雲海檜林 · Cloud Forest')).toHaveAttribute('aria-pressed', 'false')
    expect(getPlatter()).toHaveAccessibleName('播放 月光潮汐 · Moon Tide')
    expect(screen.getByRole('heading', { level: 1, name: '月光潮汐' })).toBeInTheDocument()
    expect(soundEngine.playCalls).toEqual([])
    expect(soundEngine.switchTrackCalls).toEqual([])
    expect(soundEngine.sfxCalls).toContain('drop')

    // the old spread folds flat, then the dolphin's spread rises
    expect(getBook()).toHaveAttribute('data-phase', 'folding')
    expect(getBook()).toHaveAttribute('data-scene', 'cloud-forest')
    act(() => {
      vi.advanceTimersByTime(PAGE_FOLD_MS)
    })
    expect(getBook()).toHaveAttribute('data-phase', 'standing')
    expect(getBook()).toHaveAttribute('data-scene', 'moon-tide')
    expect(getBook()).toHaveAttribute('data-animal', 'dolphin')

    await user.click(getPlatter())
    expect(soundEngine.playCalls).toEqual([{ trackId: 'moon-tide', fadeInSec: 1.5 }])
    expect(container.innerHTML.toLowerCase()).not.toContain('#ffffff')
  })

  it('crossfades over 1.5s when another record is chosen during playback, and ignores the record already playing', async () => {
    const { user, soundEngine, rootShell } = setup()

    await user.click(getPlatter())
    expect(getPlatter()).toHaveAttribute('data-status', 'playing')

    await user.click(getSleeve('月光潮汐 · Moon Tide'))
    expect(soundEngine.switchTrackCalls).toEqual([{ trackId: 'moon-tide', crossfadeSec: 1.5 }])
    expect(rootShell).toHaveAttribute('data-theme-track', 'moon-tide')
    expect(getPlatter()).toHaveAttribute('data-status', 'playing')

    await user.click(getSleeve('月光潮汐 · Moon Tide'))
    expect(soundEngine.switchTrackCalls).toHaveLength(1)

    await user.click(getSleeve('竹林夜雨 · Bamboo Rain'))
    expect(soundEngine.switchTrackCalls).toEqual([
      { trackId: 'moon-tide', crossfadeSec: 1.5 },
      { trackId: 'bamboo-rain', crossfadeSec: 1.5 },
    ])
    expect(screen.getByText(/竹林夜雨 · Bamboo Rain|Bamboo Rain · 台灣藍鵲/)).toBeInTheDocument()
  })

  it('cycles records on a >=48px sideways swipe of the platter without pausing; short or vertical drags change nothing', async () => {
    const { user, soundEngine, rootShell } = setup()
    const platter = getPlatter()

    await user.click(platter)
    expect(platter).toHaveAttribute('data-status', 'playing')

    swipe(platter, 220, 160, 1)
    expect(rootShell).toHaveAttribute('data-theme-track', 'firefly-creek')
    expect(soundEngine.switchTrackCalls).toEqual([{ trackId: 'firefly-creek', crossfadeSec: 1.5 }])
    expect(soundEngine.pauseCalls).toEqual([])
    expect(platter).toHaveAttribute('data-status', 'playing')

    // swiping right goes back, wrapping round the crate
    swipe(platter, 100, 164, 2)
    swipe(platter, 100, 164, 3)
    expect(rootShell).toHaveAttribute('data-theme-track', 'starry-paddies')

    // touch works the same way, and its trailing click is swallowed
    fireEvent.touchStart(platter, { touches: [{ clientX: 220, clientY: 200 }], changedTouches: [{ clientX: 220, clientY: 200 }] })
    fireEvent.touchEnd(platter, { changedTouches: [{ clientX: 150, clientY: 206 }] })
    fireEvent.click(platter, { detail: 1 })
    expect(rootShell).toHaveAttribute('data-theme-track', 'cloud-forest')
    expect(soundEngine.pauseCalls).toEqual([])

    const switches = soundEngine.switchTrackCalls.length
    swipe(platter, 200, 160, 4) // 40 px: under the threshold
    expect(soundEngine.switchTrackCalls).toHaveLength(switches)
    swipe(platter, 200, 140, 5, 290) // mostly vertical
    expect(soundEngine.switchTrackCalls).toHaveLength(switches)
    expect(soundEngine.pauseCalls).toEqual([])

    await user.click(platter)
    expect(soundEngine.pauseCalls).toEqual([{ fadeOutSec: 1.5 }])
  })

  it('turns the page on a sideways swipe of the book too', () => {
    const { rootShell, soundEngine } = setup()
    swipe(getBook(), 260, 180, 1)
    expect(rootShell).toHaveAttribute('data-theme-track', 'firefly-creek')
    swipe(getBook(), 100, 180, 2)
    expect(rootShell).toHaveAttribute('data-theme-track', 'cloud-forest')
    expect(soundEngine.playCalls).toEqual([])
  })

  it('plays a record dragged from the crate and dropped on the platter', () => {
    const { soundEngine, rootShell } = setup()
    const platter = getPlatter()
    platter.getBoundingClientRect = () => ({ left: 100, top: 500, width: 160, height: 160, right: 260, bottom: 660, x: 100, y: 500, toJSON: () => ({}) })
    const sleeve = getSleeve('稻田星夜 · Starry Paddies')

    fireEvent.pointerDown(sleeve, { isPrimary: true, clientX: 300, clientY: 800, pointerId: 7, button: 0 })
    fireEvent.pointerMove(sleeve, { clientX: 260, clientY: 720, pointerId: 7 })
    // the lifted record follows the finger in the desk world
    expect(getWorld().state.crate.drag).toEqual({ trackId: 'starry-paddies', clientX: 260, clientY: 720, overPlatter: false })
    fireEvent.pointerMove(sleeve, { clientX: 180, clientY: 580, pointerId: 7 })
    expect(document.querySelector('.bt-turntable')).toHaveAttribute('data-drop-ready', 'true')
    expect(getWorld().state.crate.drag).toMatchObject({ overPlatter: true })
    expect(getWorld().state.turntable.dropReady).toBe(true)
    fireEvent.pointerUp(sleeve, { clientX: 180, clientY: 580, pointerId: 7 })
    fireEvent.click(sleeve, { detail: 1 })

    expect(getWorld().state.crate.drag).toBeNull()
    expect(rootShell).toHaveAttribute('data-theme-track', 'starry-paddies')
    expect(soundEngine.playCalls).toEqual([{ trackId: 'starry-paddies', fadeInSec: 1.5 }])

    // dropped anywhere else, the record just goes back in its sleeve
    const creek = getSleeve('螢火溪澗 · Firefly Creek')
    fireEvent.pointerDown(creek, { isPrimary: true, clientX: 120, clientY: 800, pointerId: 8, button: 0 })
    fireEvent.pointerMove(creek, { clientX: 40, clientY: 400, pointerId: 8 })
    fireEvent.pointerUp(creek, { clientX: 40, clientY: 400, pointerId: 8 })
    fireEvent.click(creek, { detail: 1 })
    expect(rootShell).toHaveAttribute('data-theme-track', 'starry-paddies')
  })

  it('lowers the tonearm with the loading progress and lands it when playback starts', async () => {
    const { user, soundEngine } = setup()
    soundEngine.deferPlay = true
    const platter = getPlatter()
    const arm = () => getWorld().state.turntable.armDeg

    await user.click(platter)
    expect(platter).toHaveAttribute('data-status', 'loading')
    expect(platter).toHaveAttribute('aria-busy', 'true')
    expect(platter).toHaveAccessibleName('正在準備 雲海檜林 · Cloud Forest')
    expect(screen.getByText('聲音準備中，再按播放鍵取消')).toBeInTheDocument()

    act(() => {
      soundEngine.emit({ type: 'loading', trackId: 'cloud-forest', progress: 0.5 })
    })
    expect(arm()).toBeCloseTo(35 * 0.85 * 0.5, 1)

    act(() => {
      soundEngine.emit({ type: 'ready', trackId: 'cloud-forest' })
      soundEngine.emit({ type: 'playing', trackId: 'cloud-forest' })
    })
    expect(platter).toHaveAttribute('data-status', 'playing')
    expect(arm()).toBe(35)
    expect(getBook()).toHaveAttribute('data-status', 'playing')

    // switching while deferred loads again, then a tap cancels cleanly back to idle
    await user.click(getSleeve('竹林夜雨 · Bamboo Rain'))
    expect(platter).toHaveAttribute('data-status', 'loading')
    await user.click(platter)
    expect(soundEngine.pauseCalls).toEqual([{ fadeOutSec: 1.5 }])
    expect(platter).toHaveAttribute('data-status', 'idle')
  })

  it('shows the spread at once, without folding, under reduced motion', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      onchange: null,
      dispatchEvent: () => false,
    }))
    try {
      const { user, rootShell } = setup()
      expect(rootShell).toHaveAttribute('data-reduced-motion', 'true')
      await user.click(getSleeve('螢火溪澗 · Firefly Creek'))
      expect(getBook()).toHaveAttribute('data-phase', 'standing')
      expect(getBook()).toHaveAttribute('data-scene', 'firefly-creek')
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
