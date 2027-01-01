import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { SomiApp } from './App'
import type { DeskWorldFactory, HotspotId, ScreenRect } from './scene3d/contract'
import { FakeDeskWorld } from './test/fakes/fakeDeskWorld'
import { FakePlatformAdapter } from './test/fakes/fakePlatformAdapter'
import { FakeSoundEngine } from './test/fakes/fakeSoundEngine'
import { getBook, getPlatter, getWorld } from './test/somiQueries'

const shell = () => document.querySelector('.somi-app')!

function renderApp(deskWorld?: DeskWorldFactory) {
  const soundEngine = new FakeSoundEngine()
  const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
  const view = render(<SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} deskWorld={deskWorld} />)
  return { ...view, soundEngine, user }
}

describe('SomiApp desk world and hotspots', () => {
  it('draws into the stage and hands the world every new state, then disposes it on unmount', async () => {
    const { user, unmount } = renderApp()
    const world = getWorld()
    expect(shell()).toHaveAttribute('data-world', 'ready')
    expect(world.options.container).toHaveClass('somi-stage')
    expect(world.state.status).toBe('idle')

    await user.click(getPlatter())
    expect(world.state.status).toBe('playing')
    expect(world.state.turntable.spinning).toBe(true)

    unmount()
    expect(world.disposed).toBe(true)
  })

  it('builds a fresh world after StrictMode mounts twice, never drawing into a disposed one', () => {
    render(
      <StrictMode>
        <SomiApp soundEngine={new FakeSoundEngine()} platform={new FakePlatformAdapter(false)} />
      </StrictMode>,
    )
    expect(FakeDeskWorld.instances).toHaveLength(2)
    expect(FakeDeskWorld.instances[0].disposed).toBe(true)
    expect(FakeDeskWorld.instances[1].disposed).toBe(false)
  })

  it('lays each hotspot over its object, padded to a 44 px target, the nearer object stacked above', () => {
    renderApp()
    const rects = new Map<HotspotId, ScreenRect>([
      ['platter', { left: 100, top: 500, width: 180, height: 120, depth: 60 }],
      ['mute', { left: 300, top: 600, width: 20, height: 10, depth: 58 }],
      ['book', { left: 10, top: 40, width: 370, height: 380, depth: 80 }],
    ])
    act(() => getWorld().emitLayout(rects))

    const platter = getPlatter()
    expect(platter).toHaveAttribute('data-placed', 'true')
    expect(platter.style).toMatchObject({ left: '100px', top: '500px', width: '180px', height: '120px' })

    const mute = screen.getByRole('button', { name: '靜音' })
    expect(mute.style).toMatchObject({ left: '288px', top: '583px', width: '44px', height: '44px' })
    expect(Number(mute.style.zIndex)).toBeGreaterThan(Number(getBook().style.zIndex))

    // the world did not report the owl: its hotspot is not laid anywhere
    expect(screen.getByRole('button', { name: '關於 Somi' })).not.toHaveAttribute('data-placed')
  })

  it('keeps hotspots in place across re-renders, and moves them when the world reports a new layout', async () => {
    const { user } = renderApp()
    act(() => getWorld().emitLayout(new Map([['platter', { left: 100, top: 500, width: 180, height: 120 }]])))
    await user.click(getPlatter())
    expect(getPlatter().style.left).toBe('100px')

    act(() => getWorld().emitLayout(new Map([['platter', { left: 40, top: 520, width: 200, height: 140 }]])))
    expect(getPlatter().style).toMatchObject({ left: '40px', top: '520px', width: '200px', height: '140px' })
  })

  it('falls back to paper chips that still work when the desk world cannot start', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { user, soundEngine } = renderApp(() => {
      throw new Error('WebGL is not available')
    })
    expect(shell()).toHaveAttribute('data-world', 'unavailable')
    expect(warn).toHaveBeenCalled()

    await user.click(getPlatter())
    expect(soundEngine.playCalls).toEqual([{ trackId: 'cloud-forest', fadeInSec: 1.5 }])
    warn.mockRestore()
  })

  it('keeps paper controls live through context loss, then rebuilds once from the latest state', async () => {
    const { user, soundEngine, unmount } = renderApp()
    const old = getWorld()
    const layout = new Map<HotspotId, ScreenRect>([['platter', { left: 50, top: 100, width: 150, height: 120, depth: 40 }]])
    act(() => old.emitLayout(layout))
    await user.click(getPlatter())
    expect(getPlatter()).toHaveAttribute('data-placed')

    act(() => old.options.onContext?.(true))
    expect(shell()).toHaveAttribute('data-world', 'unavailable')
    expect(soundEngine.pauseCalls).toEqual([])
    act(() => old.emitLayout(layout))
    expect(getPlatter()).not.toHaveAttribute('data-placed')
    expect(getPlatter().style.width).toBe('')
    expect(getPlatter().style.zIndex).toBe('')

    await user.keyboard('m')
    expect(old.state.turntable.muted).toBe(false)
    act(() => old.options.onContext?.(false))
    const rebuilt = getWorld()
    expect(old.disposed).toBe(true)
    expect(rebuilt.options.initialState).toMatchObject({ status: 'playing', turntable: { muted: true } })
    expect(shell()).toHaveAttribute('data-world', 'ready')
    expect(soundEngine.playCalls).toHaveLength(1)
    expect(soundEngine.pauseCalls).toEqual([])

    act(() => {
      old.options.onContext?.(true)
      old.options.onContext?.(false)
      rebuilt.options.onContext?.(false)
      rebuilt.emitLayout(layout)
    })
    expect(FakeDeskWorld.instances).toHaveLength(2)
    expect(getPlatter().style.width).toBe('150px')

    act(() => rebuilt.options.onContext?.(true))
    unmount()
    rebuilt.options.onContext?.(false)
    expect(rebuilt.disposed).toBe(true)
    expect(FakeDeskWorld.instances).toHaveLength(2)
  })

  it('leaves the paper controls usable if rebuilding the WebGL world fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { user, soundEngine } = renderApp((options) => {
      if (FakeDeskWorld.instances.length) throw new Error('WebGL is still unavailable')
      return FakeDeskWorld.factory(options)
    })
    const world = getWorld()
    act(() => {
      world.options.onContext?.(true)
      world.options.onContext?.(false)
    })
    expect(world.disposed).toBe(true)
    expect(shell()).toHaveAttribute('data-world', 'unavailable')
    await user.click(getPlatter())
    expect(soundEngine.playCalls).toHaveLength(1)
  })
})
