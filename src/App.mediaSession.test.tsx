import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SomiApp } from './App'
import { FakePlatformAdapter } from './test/fakes/fakePlatformAdapter'
import { FakeSoundEngine } from './test/fakes/fakeSoundEngine'

interface MockMediaMetadataInit {
  title?: string
  artist?: string
  album?: string
  artwork?: Array<{ src: string; sizes?: string; type?: string }>
}

function installBrowserMediaMocks() {
  const handlers = new Map<MediaSessionAction, MediaSessionActionHandler | null>()
  const mediaSessionMock = {
    metadata: null as MockMediaMetadataInit | null,
    playbackState: 'none' as MediaSessionPlaybackState,
    setActionHandler: vi.fn((action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      handlers.set(action, handler)
    }),
  }

  class MockMediaMetadata {
    title: string
    artist: string
    album: string
    artwork: Array<{ src: string; sizes?: string; type?: string }>

    constructor(init: MockMediaMetadataInit = {}) {
      this.title = init.title ?? ''
      this.artist = init.artist ?? ''
      this.album = init.album ?? ''
      this.artwork = init.artwork ?? []
    }
  }

  const audioSessionMock = { type: 'auto' }
  const audioInstances: Array<{
    src: string
    loop: boolean
    playsInline: boolean
    muted: boolean
    currentTime: number
    play: ReturnType<typeof vi.fn>
    pause: ReturnType<typeof vi.fn>
    setAttribute: ReturnType<typeof vi.fn>
    removeAttribute: ReturnType<typeof vi.fn>
  }> = []

  const createObjectURL = vi.fn(() => 'blob:somi-app-keepalive')
  const revokeObjectURL = vi.fn()

  Object.defineProperty(navigator, 'mediaSession', {
    configurable: true,
    writable: true,
    value: mediaSessionMock,
  })
  Object.defineProperty(navigator, 'audioSession', {
    configurable: true,
    writable: true,
    value: audioSessionMock,
  })
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    writable: true,
    value: createObjectURL,
  })
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    writable: true,
    value: revokeObjectURL,
  })
  vi.stubGlobal('MediaMetadata', MockMediaMetadata)
  vi.stubGlobal(
    'Audio',
    vi.fn(function (src = '') {
      const instance = {
        src,
        loop: false,
        playsInline: false,
        muted: false,
        currentTime: 0,
        play: vi.fn(() => Promise.resolve()),
        pause: vi.fn(),
        setAttribute: vi.fn(),
        removeAttribute: vi.fn(),
      }
      audioInstances.push(instance)
      return instance
    }),
  )

  return {
    mediaSessionMock,
    handlers,
    audioSessionMock,
    audioInstances,
    createObjectURL,
    revokeObjectURL,
  }
}

const originalCreateObjectURL = Object.getOwnPropertyDescriptor(URL, 'createObjectURL')
const originalRevokeObjectURL = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL')

afterEach(() => {
  Reflect.deleteProperty(navigator, 'mediaSession')
  Reflect.deleteProperty(navigator, 'audioSession')
  if (originalCreateObjectURL) {
    Object.defineProperty(URL, 'createObjectURL', originalCreateObjectURL)
  } else {
    Reflect.deleteProperty(URL, 'createObjectURL')
  }
  if (originalRevokeObjectURL) {
    Object.defineProperty(URL, 'revokeObjectURL', originalRevokeObjectURL)
  } else {
    Reflect.deleteProperty(URL, 'revokeObjectURL')
  }
})

describe('SomiApp Media Session & keep-alive integration', () => {
  it('syncs Media Session metadata, playbackState, and keep-alive across play, track switch, pause, and unmount', async () => {
    const {
      mediaSessionMock,
      handlers,
      audioSessionMock,
      audioInstances,
      revokeObjectURL,
    } = installBrowserMediaMocks()
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()

    const { unmount } = render(
      <SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />,
    )

    expect(mediaSessionMock.playbackState).toBe('paused')
    expect(mediaSessionMock.metadata).toEqual({
      title: 'Somi — 深夜微霧',
      artist: 'Deep Mist',
      album: 'Somi 夜間助眠陪伴',
      artwork: [
        { src: './icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: './icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
    })
    expect(audioInstances).toHaveLength(0)

    const orbButton = screen.getByRole('button', { name: /輕觸光球開始陪伴/i })
    await user.click(orbButton)

    expect(mediaSessionMock.playbackState).toBe('playing')
    expect(audioSessionMock.type).toBe('playback')
    expect(audioInstances).toHaveLength(1)
    expect(audioInstances[0].play).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: /緩慢潮汐.*Slow Tide/i }))

    expect(mediaSessionMock.playbackState).toBe('playing')
    expect(mediaSessionMock.metadata?.title).toBe('Somi — 緩慢潮汐')
    expect(mediaSessionMock.metadata?.artist).toBe('Slow Tide')
    expect(audioInstances[0].play).toHaveBeenCalledTimes(1)

    await user.click(orbButton)

    expect(mediaSessionMock.playbackState).toBe('paused')
    expect(audioInstances[0].pause).toHaveBeenCalledTimes(1)

    unmount()
    expect(handlers.get('play')).toBeNull()
    expect(handlers.get('pause')).toBeNull()
    expect(handlers.get('previoustrack')).toBeNull()
    expect(handlers.get('nexttrack')).toBeNull()
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:somi-app-keepalive')
  })

  it('drives FakeSoundEngine smooth play, 1.5s crossfade next/prev, and 1.5s pause via Media Session handlers', () => {
    const { mediaSessionMock, handlers, audioInstances } = installBrowserMediaMocks()
    const soundEngine = new FakeSoundEngine()

    const { container } = render(
      <SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />,
    )

    const rootShell = container.firstElementChild as HTMLElement
    const orbButton = screen.getByRole('button', { name: /輕觸光球開始陪伴/i })

    act(() => {
      handlers.get('play')?.({ action: 'play' })
    })

    expect(soundEngine.playCalls).toEqual([{ trackId: 'deep-mist', fadeInSec: 1.5 }])
    expect(orbButton).toHaveAttribute('data-status', 'playing')
    expect(mediaSessionMock.playbackState).toBe('playing')
    expect(audioInstances[0].play).toHaveBeenCalledTimes(1)

    act(() => {
      handlers.get('nexttrack')?.({ action: 'nexttrack' })
    })
    expect(soundEngine.switchTrackCalls).toEqual([{ trackId: 'slow-tide', crossfadeSec: 1.5 }])
    expect(rootShell).toHaveAttribute('data-theme-track', 'slow-tide')
    expect(mediaSessionMock.metadata?.title).toBe('Somi — 緩慢潮汐')

    act(() => {
      handlers.get('nexttrack')?.({ action: 'nexttrack' })
    })
    expect(soundEngine.switchTrackCalls).toEqual([
      { trackId: 'slow-tide', crossfadeSec: 1.5 },
      { trackId: 'quiet-rain', crossfadeSec: 1.5 },
    ])
    expect(rootShell).toHaveAttribute('data-theme-track', 'quiet-rain')
    expect(mediaSessionMock.metadata?.title).toBe('Somi — 窗邊微雨')

    act(() => {
      handlers.get('previoustrack')?.({ action: 'previoustrack' })
    })
    expect(soundEngine.switchTrackCalls).toEqual([
      { trackId: 'slow-tide', crossfadeSec: 1.5 },
      { trackId: 'quiet-rain', crossfadeSec: 1.5 },
      { trackId: 'slow-tide', crossfadeSec: 1.5 },
    ])
    expect(rootShell).toHaveAttribute('data-theme-track', 'slow-tide')
    expect(mediaSessionMock.metadata?.title).toBe('Somi — 緩慢潮汐')

    act(() => {
      handlers.get('pause')?.({ action: 'pause' })
    })
    expect(soundEngine.pauseCalls).toEqual([{ fadeOutSec: 1.5 }])
    expect(orbButton).toHaveAttribute('data-status', 'idle')
    expect(mediaSessionMock.playbackState).toBe('paused')
    expect(audioInstances[0].pause).toHaveBeenCalledTimes(1)
  })

  it('degrades cleanly without crashing when navigator.mediaSession and Audio are missing', async () => {
    vi.stubGlobal('Audio', undefined)
    vi.stubGlobal('MediaMetadata', undefined)
    Reflect.deleteProperty(navigator, 'mediaSession')
    Reflect.deleteProperty(navigator, 'audioSession')
    Reflect.deleteProperty(URL, 'createObjectURL')

    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()

    const { container, unmount } = render(
      <SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />,
    )

    const rootShell = container.firstElementChild as HTMLElement
    const orbButton = screen.getByRole('button', { name: /輕觸光球開始陪伴/i })

    await user.click(orbButton)
    expect(orbButton).toHaveAttribute('data-status', 'playing')

    await user.click(screen.getByRole('button', { name: /緩慢潮汐.*Slow Tide/i }))
    expect(rootShell).toHaveAttribute('data-theme-track', 'slow-tide')
    expect(soundEngine.switchTrackCalls).toEqual([{ trackId: 'slow-tide', crossfadeSec: 1.5 }])

    await user.click(orbButton)
    expect(orbButton).toHaveAttribute('data-status', 'idle')
    expect(soundEngine.pauseCalls).toEqual([{ fadeOutSec: 1.5 }])

    expect(() => unmount()).not.toThrow()
  })

  it('never registers a beforeinstallprompt listener or renders an install banner', () => {
    installBrowserMediaMocks()
    const addEventListenerSpy = vi.spyOn(window, 'addEventListener')
    const soundEngine = new FakeSoundEngine()

    render(<SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />)

    const registeredEvents = addEventListenerSpy.mock.calls.map(([eventName]) => eventName)
    expect(registeredEvents).not.toContain('beforeinstallprompt')
    expect(screen.queryByText(/安裝|加入主畫面/i)).not.toBeInTheDocument()
  })

  it('pauses silent keep-alive and sets playbackState to paused on timer completion, and cancels scheduled fade on Media Session pause', async () => {
    const { mediaSessionMock, handlers, audioInstances } = installBrowserMediaMocks()
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()

    render(<SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />)

    // Select 15-minute timer, start playback, advance into final 60s window
    await user.click(screen.getByRole('button', { name: /睡眠計時器/i }))
    await user.click(screen.getByRole('button', { name: '15 分' }))
    await user.click(screen.getByRole('button', { name: /輕觸光球開始陪伴/i }))

    expect(mediaSessionMock.playbackState).toBe('playing')
    expect(audioInstances[0].play).toHaveBeenCalledTimes(1)

    act(() => {
      vi.advanceTimersByTime(14 * 60 * 1000)
    })
    expect(soundEngine.sleepFadeCalls).toEqual([60])

    // Media Session pause during fade window cancels scheduled sleep fade cleanly
    act(() => {
      handlers.get('pause')?.({ action: 'pause' })
    })
    expect(soundEngine.cancelSleepFadeCount).toBe(1)
    expect(mediaSessionMock.playbackState).toBe('paused')
    expect(audioInstances[0].pause).toHaveBeenCalledTimes(1)

    // Resume via Media Session play and let remaining 60s complete
    act(() => {
      handlers.get('play')?.({ action: 'play' })
    })
    expect(mediaSessionMock.playbackState).toBe('playing')
    expect(audioInstances[0].play).toHaveBeenCalledTimes(2)

    act(() => {
      vi.advanceTimersByTime(60 * 1000)
    })

    expect(screen.getByText('晚安，夜深了')).toBeInTheDocument()
    expect(mediaSessionMock.playbackState).toBe('paused')
    expect(audioInstances[0].pause).toHaveBeenCalledTimes(2)
  })
})
