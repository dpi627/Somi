import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SomiApp } from './App'
import { ISLAND_KEY } from './island/preferences'
import { PAGE_FOLD_MS } from './scene3d/timings'
import { PREFERENCES_STORAGE_KEY } from './storage/preferences'
import { FakeSoundEngine } from './test/fakes/fakeSoundEngine'
import { getBook, getPlatter, getSleeve, getWorld } from './test/somiQueries'

function openIsland() {
  const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
  const engine = new FakeSoundEngine()
  const { container, unmount } = render(<SomiApp soundEngine={engine} />)
  return { user, engine, world: getWorld(), root: container.firstElementChild!, unmount }
}

function button(name: string | RegExp) {
  return screen.getByRole('button', { name })
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

describe('SomiApp albums', () => {
  it('crossfades on the same page, keeps the countdown and reserves idle dimming for sleep', async () => {
    const { user, engine, world } = openIsland()
    await user.click(getPlatter())
    advance(15_000)
    expect(world.state.status).toBe('zen')

    await user.click(button('工作'))
    expect(button('工作')).toHaveAttribute('aria-pressed', 'true')
    expect(button('睡眠')).toHaveAttribute('aria-pressed', 'false')
    expect(world.state.island.mode).toBe('focus')
    expect(world.state.book.sceneId).toBe('cloud-forest')
    expect(engine.currentMode).toBe('focus')
    expect(engine.switchTrackCalls).toEqual([{ trackId: 'cloud-forest', crossfadeSec: 1.5 }])
    expect(getPlatter()).toHaveAccessibleName('暫停 森林程式 · Geek Grove')
    expect(button(/^工作計時器/)).toHaveTextContent('29:45')
    await user.click(button('工作'))
    expect(engine.switchTrackCalls).toHaveLength(1)
    advance(30_000)
    expect(world.state.status).toBe('playing')
    await user.keyboard('z')
    expect(world.state.status).toBe('zen')

    await user.click(button('睡眠'))
    expect(engine.currentMode).toBe('sleep')
    expect(getPlatter()).toHaveAccessibleName('暫停 雲海檜林 · Cloud Forest')
    expect(button(/^睡眠計時器/)).toHaveTextContent('29:15')
    advance(15_000)
    expect(world.state.status).toBe('zen')
  })

  it('counts down during a crossfade while the new instruments are prepared', async () => {
    const { user, engine } = openIsland()
    await user.click(getPlatter())
    engine.deferPlay = true
    await user.click(button('工作'))
    expect(getPlatter()).toHaveAttribute('aria-busy', 'true')
    advance(4000)
    expect(button(/^工作計時器/)).toHaveTextContent('29:56')
    await user.click(getPlatter())
    advance(4000)
    expect(button(/^工作計時器/)).toHaveTextContent('29:56')
  })

  it('offers five work tracks, restores the chosen ambience without autoplay and ends with a break', async () => {
    const { user, engine, unmount } = openIsland()
    await user.click(button('工作'))
    const crate = screen.getByRole('group', { name: '唱片箱' })
    expect(
      within(crate)
        .getAllByRole('button')
        .map((item) => item.textContent),
    ).toEqual(['森林程式', '溪畔咖啡', '海島電台', '竹屋聽雨', '稻浪書房'])
    await user.click(getSleeve('竹屋聽雨 · Rain Room'))
    expect(engine.playCalls).toEqual([])
    unmount()

    const reopened = openIsland()
    expect(getPlatter()).toHaveAccessibleName('播放 竹屋聽雨 · Rain Room')
    expect(reopened.engine.playCalls).toEqual([])
    await reopened.user.click(getPlatter())
    expect(reopened.engine.currentMode).toBe('focus')
    expect(reopened.engine.currentTrackId).toBe('bamboo-rain')
    await reopened.user.click(button('下一首'))
    expect(getPlatter()).toHaveAccessibleName('暫停 稻浪書房 · Field Notes')
    expect(reopened.engine.currentMode).toBe('focus')
    advance(30 * 60_000)
    expect(reopened.engine.isPlaying).toBe(false)
    expect(reopened.world.state.status).toBe('completed')
    expect(screen.getByText('工作時間到，休息一下吧')).toBeVisible()
    expect(screen.queryByText(/晚安/)).toBeNull()
    await reopened.user.click(button('閱讀台灣穿山甲的故事'))
    expect(screen.getByRole('status')).toHaveTextContent('台灣穿山甲')
    expect(screen.queryByText('工作時間到，休息一下吧')).toBeNull()
  })
})

describe('SomiApp portraits', () => {
  it('opens and shuts the eyes of every portrait with those of the friends in the book', async () => {
    const { user, world } = openIsland()
    const eyes = () => [...document.querySelectorAll('.portrait')].map((portrait) => portrait.getAttribute('data-awake'))
    expect(eyes()).toEqual(Array(7).fill('false'))
    expect(world.state.awake).toBe(false)
    await user.click(button('工作'))
    await user.click(button(/^我的旅伴/))
    expect(eyes()).toEqual(Array(15).fill('true'))
    expect(world.state.awake).toBe(true)
    await user.keyboard('{Escape}')
    await user.click(getPlatter())
    advance(30 * 60_000)
    expect(world.state).toMatchObject({ status: 'completed', awake: false })
    expect(new Set(eyes())).toEqual(new Set(['false']))
  })
})

describe('SomiApp storybook', () => {
  it('keeps a story opened from the player while its page is still turning', async () => {
    const { user, world } = openIsland()
    await user.click(button('下一首'))
    expect(world.state.book.phase).toBe('folding')
    await user.click(button('閱讀莫氏樹蛙的故事'))
    advance(PAGE_FOLD_MS)
    expect(screen.getByRole('status')).toHaveTextContent('莫氏樹蛙')
    expect(button('閱讀莫氏樹蛙的故事')).toHaveAttribute('aria-expanded', 'true')
    await user.click(button('下一首'))
    advance(PAGE_FOLD_MS)
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('dismisses an incoming story if the reader reverses the turn before it settles', async () => {
    const { user, world } = openIsland()
    await user.click(button('下一首'))
    await user.click(button('閱讀莫氏樹蛙的故事'))
    await user.click(button('上一首'))
    advance(PAGE_FOLD_MS)
    expect(world.state.book.sceneId).toBe('cloud-forest')
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('uses the selected companion and pronoun in both albums, including after a restart', async () => {
    const { user, world, unmount } = openIsland()
    const profile = button(/^我的旅伴/)
    await user.click(profile)
    expect(screen.getByRole('dialog', { name: '我的旅伴' })).toHaveAttribute('aria-modal', 'true')
    expect(button('米米兔')).toHaveAttribute('aria-pressed', 'true')
    await user.click(button('橘子貓'))
    await user.click(button('女生'))
    expect(world.state.island.friend).toBe('cat')
    await user.keyboard('{Escape}')
    expect(profile).toHaveFocus()
    await user.click(button('閱讀台灣黑熊的故事'))
    expect(screen.getByRole('status')).toHaveTextContent('她收集了 1 / 5 顆星')
    expect(screen.getByRole('status')).toHaveTextContent('小熊把最後一片雲')
    await user.click(button('工作'))
    expect(screen.getByRole('status')).toHaveTextContent('小熊在寫一段程式')
    unmount()

    const next = openIsland()
    expect(next.world.state.island.friend).toBe('cat')
    await next.user.click(button('閱讀台灣黑熊的故事'))
    await next.user.click(button('我的旅伴，已收集 1 顆星'))
    expect(button('女生')).toHaveAttribute('aria-pressed', 'true')
    expect(button('橘子貓')).toHaveAttribute('aria-pressed', 'true')
    await next.user.click(button('男生'))
    await next.user.keyboard('{Escape}')
    expect(screen.getByRole('status')).toHaveTextContent('他收集了 1 / 5 顆星')
    await next.user.click(button(/^我的旅伴/))
    await next.user.click(button('奶油犬'))
    await next.user.click(button('不指定'))
    await next.user.keyboard('{Escape}')
    expect(screen.getByRole('status')).toHaveTextContent('奶油犬收集了 1 / 5 顆星')
  })

  it('awards one star per animal across both albums and restores the crown', async () => {
    const { user, world, unmount } = openIsland()
    world.pickResult = { kind: 'animal', trackId: 'cloud-forest' }
    await user.click(getBook())
    expect(button('我的旅伴，已收集 1 顆星')).toBeVisible()
    await user.click(button('工作'))
    await user.click(button('閱讀台灣黑熊的故事'))
    expect(button('我的旅伴，已收集 1 顆星')).toBeVisible()

    for (const animal of ['莫氏樹蛙', '台灣白海豚', '台灣藍鵲', '台灣穿山甲']) {
      expect(world.state.island.crowned).toBe(false)
      await user.click(button('下一首'))
      advance(PAGE_FOLD_MS)
      await user.click(button('閱讀' + animal + '的故事'))
      expect(screen.getByRole('status')).toHaveTextContent(animal)
    }
    expect(world.state.island.crowned).toBe(true)
    unmount()
    const next = openIsland()
    expect(next.world.state.island.crowned).toBe(true)
    await next.user.click(button('我的旅伴，已收集 5 顆星'))
    expect(screen.getAllByRole('img', { name: /已收集$/ })).toHaveLength(5)
    expect(screen.getByText(/金色小皇冠/)).toBeVisible()
  })
})

describe('SomiApp island settings', () => {
  it('advances automatic light and seasons on the clock and on return, then respects manual choices', async () => {
    vi.setSystemTime(new Date(2026, 7, 31, 15, 59))
    const { user, world, root, unmount } = openIsland()
    await user.click(button('場景設定'))
    for (const name of ['時光', '季節']) {
      const group = screen.getByRole('group', { name })
      await user.click(within(group).getByRole('button', { name: '自動' }))
    }
    await user.keyboard('{Escape}')
    expect(world.state.island).toMatchObject({ light: 'day', season: 'summer' })
    advance(60_000)
    expect(root).toHaveAttribute('data-world-mode', 'dusk')
    vi.setSystemTime(new Date(2026, 8, 1, 0, 1))
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect(world.state.island).toMatchObject({ light: 'night', season: 'autumn' })
    expect(root).toHaveAttribute('data-season', 'autumn')
    await user.click(button('場景設定'))
    await user.click(button('黃昏'))
    await user.click(button('冬'))
    await user.keyboard('{Escape}')
    expect(world.state.island).toMatchObject({ light: 'dusk', season: 'winter' })
    unmount()
    vi.setSystemTime(new Date(2027, 3, 1, 12))
    expect(openIsland().world.state.island).toMatchObject({ light: 'dusk', season: 'winter' })
  })

  it('recovers from broken island JSON without losing legacy audio preferences', async () => {
    localStorage.setItem(ISLAND_KEY, '{bad json')
    localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({ version: 1, trackId: 'slow-tide', timerMinutes: 45 }),
    )
    const { user, world } = openIsland()
    expect(world.state.island).toMatchObject({ friend: 'bunny', mode: 'sleep', crowned: false })
    expect(getPlatter()).toHaveAccessibleName('播放 月光潮汐 · Moon Tide')
    expect(button(/^睡眠計時器/)).toHaveTextContent('45:00')
    await user.click(button('閱讀台灣白海豚的故事'))
    expect(JSON.parse(localStorage.getItem(ISLAND_KEY)!)).toMatchObject({ stamps: ['moon-tide'] })
  })
})
