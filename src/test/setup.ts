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

// jsdom has no WebGL: the three.js desk world is replaced by a fake that records the WorldState it is given. The loader
// answers synchronously (a thenable), so the world exists as soon as SomiApp has rendered.
vi.mock('../scene3d/loadDeskWorld', async () => {
  const { FakeDeskWorld } = await import('./fakes/fakeDeskWorld')
  return {
    loadDeskWorld: () => ({ then: (resolve: (factory: typeof FakeDeskWorld.factory) => void) => resolve(FakeDeskWorld.factory) }),
  }
})

import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { FakeDeskWorld } from './fakes/fakeDeskWorld'

afterEach(() => {
  cleanup()
  localStorage.clear()
  FakeDeskWorld.instances = []
})
