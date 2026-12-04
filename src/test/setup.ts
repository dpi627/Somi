import { vi, afterEach } from 'vitest'

// Fake timers must be installed before any module captures the real ones
vi.useFakeTimers()
vi.setSystemTime(new Date('2026-01-01T23:00:00'))

// RTL & user-event only auto-advance fake timers when globalThis.jest exists
;(globalThis as unknown as { jest?: unknown }).jest = {
  advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms),
}

// Synthesis yields to the browser between notes through a message-channel task, which jsdom never delivers
// while fake timers are installed. Tests run the synthesis straight through.
vi.mock('../audio/music/yieldToMain', () => ({ yieldToMain: () => Promise.resolve() }))

import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'

afterEach(() => {
  cleanup()
  localStorage.clear()
})
