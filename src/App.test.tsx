import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { SomiApp } from './App'
import { FakeAudioContext } from './test/fakes/fakeAudioContext'
import { FakePlatformAdapter } from './test/fakes/fakePlatformAdapter'
import { FakeSoundEngine } from './test/fakes/fakeSoundEngine'

function parseScaleFromTransform(transform: string): number {
  const match = transform.match(/scale\(([^,)]+)/)
  return match ? Number.parseFloat(match[1]) : 1
}

describe('SomiApp tracer bullet', () => {
  it('keeps the default sound engine connected to the player through StrictMode effect cleanup', async () => {
    vi.stubGlobal('AudioContext', FakeAudioContext)
    try {
      const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
      render(<StrictMode><SomiApp /></StrictMode>)
      const orb = screen.getByRole('button', { name: /輕觸光球開始陪伴/ })

      await user.click(orb)

      expect(await screen.findByRole('button', { name: /暫停播放/ })).toBe(orb)
      expect(orb).toHaveAttribute('data-status', 'playing')
      expect(orb).toHaveAttribute('aria-pressed', 'true')
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('renders the nocturnal idle canvas without pure white, Somi wordmark, prompt hint, and open-eye orb', () => {
    vi.setSystemTime(new Date('2026-01-01T23:00:00'))
    const soundEngine = new FakeSoundEngine()
    const platform = new FakePlatformAdapter(false)

    const { container } = render(
      <SomiApp soundEngine={soundEngine} platform={platform} />,
    )

    expect(screen.getByText('Somi')).toBeInTheDocument()
    expect(screen.getByText('輕觸光球開始陪伴')).toBeInTheDocument()

    const orbButton = screen.getByRole('button', { name: /輕觸光球開始陪伴/i })
    expect(orbButton).toHaveAttribute('aria-pressed', 'false')
    expect(orbButton).toHaveAttribute('data-status', 'idle')
    expect(screen.getByRole('heading', { level: 1, name: '深夜微霧' })).toBeInTheDocument()
    expect(orbButton.querySelector('[data-orbit]')).toBeInTheDocument()

    const eyesSvg = orbButton.querySelector('[data-eyes]')
    expect(eyesSvg).toHaveAttribute('data-eyes', 'open')

    expect(container.innerHTML.toLowerCase()).not.toContain('#ffffff')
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

  it('plays Deep Mist with 1.5s fade-in on orb click, runs 4s inhale / 6s exhale breathing cycle, and pauses with 1.5s fade-out on second click', async () => {
    vi.setSystemTime(new Date('2026-01-01T23:00:00'))
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()
    const platform = new FakePlatformAdapter(false)

    render(<SomiApp soundEngine={soundEngine} platform={platform} />)

    const orbButton = screen.getByRole('button', { name: /輕觸光球開始陪伴/i })
    await user.click(orbButton)

    expect(soundEngine.playCalls).toEqual([{ trackId: 'deep-mist', fadeInSec: 1.5 }])
    expect(orbButton).toHaveAttribute('aria-pressed', 'true')
    expect(orbButton).toHaveAttribute('data-status', 'playing')
    expect(orbButton.querySelector('[data-eyes]')).toHaveAttribute('data-eyes', 'closed')

    const orbCore = screen.getByTestId('orb-core')
    act(() => {
      vi.advanceTimersByTime(4000)
    })
    expect(parseScaleFromTransform(orbCore.style.transform)).toBeCloseTo(1.07, 2)

    act(() => {
      vi.advanceTimersByTime(6000)
    })
    expect(parseScaleFromTransform(orbCore.style.transform)).toBeCloseTo(1, 2)

    await user.click(orbButton)

    expect(soundEngine.pauseCalls).toEqual([{ fadeOutSec: 1.5 }])
    expect(orbButton).toHaveAttribute('aria-pressed', 'false')
    expect(orbButton).toHaveAttribute('data-status', 'idle')
    expect(orbButton.querySelector('[data-eyes]')).toHaveAttribute('data-eyes', 'open')
    expect(screen.getByText('輕觸光球開始陪伴')).toBeInTheDocument()
  })
})
