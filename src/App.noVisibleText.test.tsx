import { act, render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SomiApp } from './App'
import { FakePlatformAdapter } from './test/fakes/fakePlatformAdapter'
import { FakeSoundEngine } from './test/fakes/fakeSoundEngine'
import { getPlatter } from './test/somiQueries'

/** Text a sighted reader would see: every non-blank text node not inside a screen-reader-only element. */
function visibleText(root: Element | null): string[] {
  if (!root) return []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const out: string[] = []
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent?.trim()
    if (text && !node.parentElement?.closest('.sr-only')) out.push(text)
  }
  return out
}

describe('SomiApp prints no text on the desk', () => {
  it('keeps the cover, the room and the desk wordless: what they say is spoken to screen readers only', () => {
    render(<SomiApp showCover soundEngine={new FakeSoundEngine()} platform={new FakePlatformAdapter(false)} />)
    expect(visibleText(document.querySelector('.somi-cover'))).toEqual([])
    expect(visibleText(document.querySelector('.somi-room'))).toEqual([])
  })

  it('stays wordless while playing, in Zen and at goodnight', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    render(<SomiApp soundEngine={new FakeSoundEngine()} platform={new FakePlatformAdapter(true)} />)
    const room = () => document.querySelector('.somi-room')

    await user.click(getPlatter())
    expect(visibleText(room())).toEqual([])

    act(() => {
      vi.advanceTimersByTime(15_000)
    })
    expect(document.querySelector('.somi-app')).toHaveAttribute('data-player-status', 'zen')
    expect(visibleText(room())).toEqual([])

    act(() => {
      vi.advanceTimersByTime(30 * 60 * 1000)
    })
    expect(document.querySelector('.somi-app')).toHaveAttribute('data-player-status', 'completed')
    expect(visibleText(room())).toEqual([])
  })
})
