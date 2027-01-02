import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SomiApp } from './App'
import { COVER_CLOSE_MS, COVER_OPEN_MS, REVEAL_FADE_MS } from './scene3d/timings'
import { FakePlatformAdapter } from './test/fakes/fakePlatformAdapter'
import { FakeSoundEngine } from './test/fakes/fakeSoundEngine'
import { getBook, getPlatter, getWorld } from './test/somiQueries'

function setup() {
  const soundEngine = new FakeSoundEngine()
  render(<SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />)
  return { soundEngine, world: getWorld(), book: getBook(), shell: document.querySelector('.somi-app')! }
}

const tap = (target: HTMLElement, x = 200, y = 300, pointerId = 1) => {
  fireEvent.pointerDown(target, { isPrimary: true, clientX: x, clientY: y, pointerId, button: 0 })
  fireEvent.pointerUp(target, { clientX: x, clientY: y, pointerId, button: 0 })
}

describe('SomiApp: tapping the sleeper names it', () => {
  it('stands the paper tag up on a tap and keeps it, and the next tap lets it fade', () => {
    const { world, book, soundEngine } = setup()
    world.pickResult = { kind: 'animal', trackId: 'cloud-forest' }

    tap(book)
    expect(world.pickCalls).toEqual([[200, 300]])
    expect(world.state.reveal).toEqual({ trackId: 'cloud-forest', phase: 'shown' })
    expect(book).toHaveAttribute('data-reveal', 'shown')

    act(() => {
      vi.advanceTimersByTime(10_000)
    })
    expect(world.state.reveal?.phase).toBe('shown')

    tap(book)
    expect(world.state.reveal).toEqual({ trackId: 'cloud-forest', phase: 'fading' })
    act(() => {
      vi.advanceTimersByTime(REVEAL_FADE_MS)
    })
    expect(world.state.reveal).toBeNull()
    expect(book).not.toHaveAttribute('data-reveal')
    // naming the sleeper is all a tap does: the music is left alone
    expect(soundEngine.playCalls).toEqual([])
  })

  it('shows nothing when the tap lands beside the sleeper, or the finger drifts off it before lifting', () => {
    const { world, book } = setup()
    world.pickResult = null
    tap(book)
    expect(world.state.reveal).toBeNull()

    world.pickResult = { kind: 'animal', trackId: 'cloud-forest' }
    fireEvent.pointerDown(book, { isPrimary: true, clientX: 200, clientY: 300, pointerId: 2, button: 0 })
    fireEvent.pointerUp(book, { clientX: 200, clientY: 340, pointerId: 2, button: 0 })
    expect(world.state.reveal).toBeNull()
  })

  it('turns the page on a swipe that starts on the sleeper, without naming it', () => {
    const { world, book, shell } = setup()
    world.pickResult = { kind: 'animal', trackId: 'cloud-forest' }

    fireEvent.pointerDown(book, { isPrimary: true, clientX: 260, clientY: 200, pointerId: 1, button: 0 })
    fireEvent.pointerMove(book, { clientX: 220, clientY: 201, pointerId: 1 })
    fireEvent.pointerUp(book, { clientX: 180, clientY: 200, pointerId: 1 })
    fireEvent.click(book, { detail: 1 })

    expect(shell).toHaveAttribute('data-theme-track', 'firefly-creek')
    expect(world.state.reveal).toBeNull()
  })

  it('forgets the tap when the browser takes the pointer away', () => {
    const { world, book } = setup()
    world.pickResult = { kind: 'animal', trackId: 'cloud-forest' }
    fireEvent.pointerDown(book, { isPrimary: true, clientX: 200, clientY: 300, pointerId: 1, button: 0 })
    fireEvent.pointerCancel(book, { pointerId: 1 })
    fireEvent.pointerUp(book, { clientX: 200, clientY: 300, pointerId: 1 })
    expect(world.state.reveal).toBeNull()
  })
})

describe('SomiApp: the clasp closes the book', () => {
  it('swings the cover shut, stops the music, and gives the cover back, which opens again', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const { world, book, soundEngine, shell } = setup()
    world.pickResult = { kind: 'animal', trackId: 'cloud-forest' }
    tap(book)
    await user.click(getPlatter())
    expect(soundEngine.playCalls).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: '扣上書扣，闔上故事書' }))

    expect(soundEngine.pauseCalls.at(-1)).toEqual({ fadeOutSec: 1.5 })
    expect(world.state.cover).toEqual({ phase: 'closed', stirring: false, pressed: false })
    expect(world.state.book.phase).toBe('closed')
    expect(world.state.reveal).toBeNull()
    expect(shell).toHaveAttribute('data-book', 'closed')
    const cover = screen.getByRole('button', { name: '翻開 Somi 故事書' })
    expect(cover).toHaveFocus()
    expect(screen.queryByRole('button', { name: '扣上書扣，闔上故事書' })).toBeNull()

    await user.click(cover)
    act(() => {
      vi.advanceTimersByTime(COVER_OPEN_MS)
    })
    expect(world.state.cover.phase).toBe('gone')
    expect(shell).toHaveAttribute('data-book', 'open')
  })

  it('lifts the strap under the pointer and for the keyboard, and lays it down again once fastened', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const { world, shell } = setup()
    const strap = screen.getByRole('button', { name: '扣上書扣，闔上故事書' })
    expect(world.state.clasp.lifted).toBe(false)
    await user.hover(strap)
    expect(world.state.clasp.lifted).toBe(true)
    await user.unhover(strap)
    expect(world.state.clasp.lifted).toBe(false)

    act(() => strap.focus())
    expect(world.state.clasp.lifted).toBe(true)
    await user.keyboard('{Enter}')
    expect(shell).toHaveAttribute('data-book', 'closed')
    expect(world.state.clasp.lifted).toBe(false)
  })

  it('opens again at once when the reader changes their mind while the book is still shutting', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const { world } = setup()
    await user.click(screen.getByRole('button', { name: '扣上書扣，闔上故事書' }))
    act(() => {
      vi.advanceTimersByTime(COVER_CLOSE_MS / 2)
    })
    await user.click(screen.getByRole('button', { name: '翻開 Somi 故事書' }))
    expect(world.state.cover.phase).toBe('opening')
    act(() => {
      vi.advanceTimersByTime(COVER_OPEN_MS)
    })
    expect(world.state).toMatchObject({ cover: { phase: 'gone' }, book: { phase: 'standing' } })
  })
})
