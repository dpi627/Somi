import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import App, { SomiApp } from './App'
import { FakeAudioContext } from './test/fakes/fakeAudioContext'
import { FakePlatformAdapter } from './test/fakes/fakePlatformAdapter'
import { FakeSoundEngine } from './test/fakes/fakeSoundEngine'
import { COVER_OPEN_MS, COVER_REVEAL_MS } from './scene3d/timings'
import { getBook, getPlatter, getWorld } from './test/somiQueries'

describe('SomiApp tracer bullet', () => {
  it('keeps the default sound engine connected to the player through StrictMode effect cleanup', async () => {
    vi.stubGlobal('AudioContext', FakeAudioContext)
    try {
      const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
      render(<StrictMode><SomiApp /></StrictMode>)
      const platter = screen.getByRole('button', { name: '播放 雲海檜林 · Cloud Forest' })

      await user.click(platter)

      expect(await screen.findByRole('button', { name: '暫停 雲海檜林 · Cloud Forest' }, { timeout: 4000 })).toBe(platter)
      expect(platter).toHaveAttribute('data-status', 'playing')
      expect(platter).toHaveAttribute('aria-pressed', 'true')
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('renders the bedside night world without pure white: wordmark, the open book, the record ready on the platter', () => {
    vi.setSystemTime(new Date('2026-01-01T23:00:00'))
    const { container } = render(<SomiApp soundEngine={new FakeSoundEngine()} platform={new FakePlatformAdapter(false)} />)

    expect(screen.getByText('Somi')).toBeInTheDocument()
    expect(screen.getByText('按播放鍵開始聆聽')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: '雲海檜林' })).toBeInTheDocument()
    expect(screen.getByText(/台灣黑熊/)).toBeInTheDocument()

    const platter = getPlatter()
    expect(platter).toHaveAccessibleName('播放 雲海檜林 · Cloud Forest')
    expect(platter).toHaveAttribute('aria-pressed', 'false')
    expect(platter).toHaveAttribute('data-status', 'idle')

    // the sleeper is half awake while nothing plays, and the bear's spread stands open
    const book = getBook()
    expect(book).toHaveAttribute('data-status', 'idle')
    expect(book).toHaveAttribute('data-phase', 'standing')
    expect(book).toHaveAttribute('data-scene', 'cloud-forest')
    expect(book).toHaveAttribute('data-animal', 'bear')
    expect(getWorld().state.book).toEqual({ sceneId: 'cloud-forest', phase: 'standing', turn: 1 })

    expect(container.innerHTML.toLowerCase()).not.toMatch(/#fff(fff)?\b|#000(000)?\b/)
  })

  it.each([
    ['2026-01-01T06:00:00', '白晝喧囂暫時擱在一旁，深呼吸，讓節奏緩下來。'],
    ['2026-01-01T17:59:00', '白晝喧囂暫時擱在一旁，深呼吸，讓節奏緩下來。'],
    ['2026-01-01T18:00:00', '夜色慢慢降臨了，把今天的光亮與思緒輕輕收好。'],
    ['2026-01-01T21:59:00', '夜色慢慢降臨了，把今天的光亮與思緒輕輕收好。'],
    ['2026-01-01T22:00:00', '已經很晚了，讓 Somi 陪你把節奏放慢。'],
    ['2026-01-02T01:59:00', '已經很晚了，讓 Somi 陪你把節奏放慢。'],
    ['2026-01-02T02:00:00', '凌晨的夜很安靜，不需要急著睡著，只管閉眼休息。'],
    ['2026-01-02T05:59:00', '凌晨的夜很安靜，不需要急著睡著，只管閉眼休息。'],
  ])('displays the appropriate time-period greeting at %s', (isoTime, expectedGreeting) => {
    vi.setSystemTime(new Date(isoTime))
    render(<SomiApp soundEngine={new FakeSoundEngine()} platform={new FakePlatformAdapter(false)} />)
    expect(screen.getByText(expectedGreeting)).toBeInTheDocument()
  })

  it('plays Cloud Forest with a 1.5s fade-in when the record is tapped, puts the bear to sleep, and pauses with a 1.5s fade-out on the second tap', async () => {
    vi.setSystemTime(new Date('2026-01-01T23:00:00'))
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()

    render(<SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />)

    const platter = getPlatter()
    await user.click(platter)

    expect(soundEngine.playCalls).toEqual([{ trackId: 'cloud-forest', fadeInSec: 1.5 }])
    expect(platter).toHaveAttribute('aria-pressed', 'true')
    expect(platter).toHaveAccessibleName('暫停 雲海檜林 · Cloud Forest')
    expect(getBook()).toHaveAttribute('data-status', 'playing')
    expect(screen.getByText('正在播放，再按播放鍵暫停')).toBeInTheDocument()
    // the tonearm swings onto the record and paper sounds mark the gesture
    expect(getWorld().state.turntable).toMatchObject({ armDeg: 35, spinning: true })
    expect(soundEngine.sfxCalls).toContain('arm')

    await user.click(platter)

    expect(soundEngine.pauseCalls).toEqual([{ fadeOutSec: 1.5 }])
    expect(platter).toHaveAttribute('aria-pressed', 'false')
    expect(getBook()).toHaveAttribute('data-status', 'idle')
    expect(getWorld().state.turntable).toMatchObject({ armDeg: 0, spinning: false })
    expect(screen.getByText('按播放鍵開始聆聽')).toBeInTheDocument()
  })

  it('tells the engine how long the sleep arc should run: to the start of the final fade, or open-ended without a timer', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()
    render(<SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />)

    await user.click(getPlatter())
    expect(soundEngine.arcLengthCalls.at(-1)).toBe(30 * 60 - 60)

    await user.click(screen.getByRole('button', { name: /睡眠計時器/ }))
    await user.click(screen.getByRole('button', { name: '無限' }))
    expect(soundEngine.arcLengthCalls.at(-1)).toBeNull()
  })

  it('opens on the closed book: tapping the cover unlocks audio with a paper sound and opens the spread', async () => {
    vi.stubGlobal('AudioContext', FakeAudioContext)
    try {
      const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
      render(<App />)
      expect(getBook()).toHaveAttribute('data-phase', 'standing')
      await user.click(screen.getByRole('button', { name: /拉書籤/ }))

      const cover = screen.getByRole('button', { name: '翻開 Somi 故事書' })
      expect(getBook()).toHaveAttribute('data-phase', 'closed')
      expect(document.querySelector('.somi-room')).toHaveAttribute('inert')

      // The cover turns first; the spread only rises once the camera dives into it
      await user.click(cover)
      expect(getBook()).toHaveAttribute('data-phase', 'closed')

      act(() => {
        vi.advanceTimersByTime(COVER_REVEAL_MS)
      })
      expect(getBook()).toHaveAttribute('data-phase', 'standing')
      expect(screen.getByRole('button', { name: '翻開 Somi 故事書' })).toBeInTheDocument()

      act(() => {
        vi.advanceTimersByTime(COVER_OPEN_MS - COVER_REVEAL_MS)
      })
      expect(screen.queryByRole('button', { name: '翻開 Somi 故事書' })).not.toBeInTheDocument()
      expect(document.querySelector('.somi-room')).not.toHaveAttribute('inert')
      expect(getPlatter()).toBeInTheDocument()
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
