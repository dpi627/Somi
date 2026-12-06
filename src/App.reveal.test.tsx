import { act, fireEvent, render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SomiApp } from './App'
import { REVEAL_FADE_MS } from './scene3d/timings'
import { FakePlatformAdapter } from './test/fakes/fakePlatformAdapter'
import { FakeSoundEngine } from './test/fakes/fakeSoundEngine'
import { getBook, getWorld } from './test/somiQueries'

function setup() {
  const soundEngine = new FakeSoundEngine()
  render(<SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />)
  return { soundEngine, world: getWorld(), book: getBook(), shell: document.querySelector('.somi-app')! }
}

const press = (target: HTMLElement, x = 200, y = 300, pointerId = 1) =>
  fireEvent.pointerDown(target, { isPrimary: true, clientX: x, clientY: y, pointerId, button: 0 })

describe('SomiApp: pressing the sleeper names it', () => {
  it('stands the paper tag up for as long as the sleeper is pressed, and fades it after the finger lifts', () => {
    const { world, book, soundEngine } = setup()
    world.pickResult = { kind: 'animal', trackId: 'cloud-forest' }

    press(book)
    expect(world.pickCalls).toEqual([[200, 300]])
    expect(world.state.reveal).toEqual({ trackId: 'cloud-forest', phase: 'held' })
    expect(book).toHaveAttribute('data-reveal', 'held')

    act(() => {
      vi.advanceTimersByTime(5000)
    })
    expect(world.state.reveal?.phase).toBe('held')

    fireEvent.pointerUp(book, { clientX: 200, clientY: 300, pointerId: 1 })
    expect(world.state.reveal).toEqual({ trackId: 'cloud-forest', phase: 'fading' })
    act(() => {
      vi.advanceTimersByTime(REVEAL_FADE_MS)
    })
    expect(world.state.reveal).toBeNull()
    expect(book).not.toHaveAttribute('data-reveal')
    // naming the sleeper is all a press does: the music is left alone
    expect(soundEngine.playCalls).toEqual([])
  })

  it('shows nothing when the press lands beside the sleeper', () => {
    const { world, book } = setup()
    world.pickResult = null
    press(book)
    expect(world.state.reveal).toBeNull()
  })

  it('turns the page on a swipe that starts on the sleeper, and the tag lets go instead of sticking', () => {
    const { world, book, shell } = setup()
    world.pickResult = { kind: 'animal', trackId: 'cloud-forest' }

    press(book, 260, 200)
    fireEvent.pointerMove(book, { clientX: 220, clientY: 201, pointerId: 1 })
    expect(world.state.reveal?.phase).toBe('fading')
    fireEvent.pointerUp(book, { clientX: 180, clientY: 200, pointerId: 1 })
    fireEvent.click(book, { detail: 1 })

    expect(shell).toHaveAttribute('data-theme-track', 'firefly-creek')
    act(() => {
      vi.advanceTimersByTime(REVEAL_FADE_MS)
    })
    expect(world.state.reveal).toBeNull()
  })

  it('lets go when the browser takes the pointer away', () => {
    const { world, book } = setup()
    world.pickResult = { kind: 'animal', trackId: 'cloud-forest' }
    press(book)
    fireEvent.pointerCancel(book, { pointerId: 1 })
    expect(world.state.reveal?.phase).toBe('fading')
  })
})
