import { vi, afterEach } from 'vitest'

// MUST execute before any module imports gsap
vi.useFakeTimers()
vi.setSystemTime(new Date('2026-01-01T23:00:00'))

// RTL & user-event only auto-advance fake timers when globalThis.jest exists
;(globalThis as unknown as { jest?: unknown }).jest = {
  advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms),
}

import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'

afterEach(() => {
  cleanup()
  localStorage.clear()
})
