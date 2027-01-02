import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMediaSessionBridge } from './mediaSessionBridge'
import { TRACK_BY_ID, trackFor } from '../data/tracks'

interface MockMediaMetadataInit {
  title?: string
  artist?: string
  album?: string
  artwork?: Array<{ src: string; sizes?: string; type?: string }>
}

const DEEP_MIST = TRACK_BY_ID['cloud-forest']
const SLOW_TIDE = TRACK_BY_ID['moon-tide']

function readAscii(view: DataView, start: number, length: number): string {
  let out = ''
  for (let i = 0; i < length; i += 1) {
    out += String.fromCharCode(view.getUint8(start + i))
  }
  return out
}

function installMockMediaSession() {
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

  Object.defineProperty(navigator, 'mediaSession', {
    configurable: true,
    writable: true,
    value: mediaSessionMock,
  })
  vi.stubGlobal('MediaMetadata', MockMediaMetadata)

  return { mediaSessionMock, handlers }
}

function installKeepAliveMocks(options?: { playImpl?: () => Promise<void> | undefined }) {
  const createdBlobs: Blob[] = []
  const audioInstances: Array<{
    src: string
    loop: boolean
    playsInline: boolean
    muted: boolean
    currentTime: number
    attributes: Record<string, string>
    play: ReturnType<typeof vi.fn>
    pause: ReturnType<typeof vi.fn>
    setAttribute: ReturnType<typeof vi.fn>
    removeAttribute: ReturnType<typeof vi.fn>
  }> = []

  const audioSessionMock = { type: 'auto' }
  Object.defineProperty(navigator, 'audioSession', {
    configurable: true,
    writable: true,
    value: audioSessionMock,
  })

  const createObjectURL = vi.fn((blob: Blob) => {
    createdBlobs.push(blob)
    return `blob:somi-keepalive-${createdBlobs.length}`
  })
  const revokeObjectURL = vi.fn()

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

  const MockAudio = vi.fn(function (src = '') {
    const attributes: Record<string, string> = {}
    const instance = {
      src,
      loop: false,
      playsInline: false,
      muted: false,
      currentTime: 0,
      attributes,
      play: vi.fn(options?.playImpl ?? (() => Promise.resolve())),
      pause: vi.fn(),
      setAttribute: vi.fn((name: string, val: string) => {
        attributes[name] = val
      }),
      removeAttribute: vi.fn((name: string) => {
        delete attributes[name]
        if (name === 'src') {
          instance.src = ''
        }
      }),
    }
    audioInstances.push(instance)
    return instance
  })

  vi.stubGlobal('Audio', MockAudio)

  return {
    audioSessionMock,
    createdBlobs,
    audioInstances,
    createObjectURL,
    revokeObjectURL,
    MockAudio,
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

describe('MediaSessionBridge', () => {
  it('updates MediaMetadata and playbackState when syncing playing and paused tracks', () => {
    const { mediaSessionMock } = installMockMediaSession()
    installKeepAliveMocks()

    const bridge = createMediaSessionBridge({
      onPlay: vi.fn(),
      onPause: vi.fn(),
      onPreviousTrack: vi.fn(),
      onNextTrack: vi.fn(),
    })

    bridge.sync({ track: DEEP_MIST, isPlaying: true })

    expect(mediaSessionMock.playbackState).toBe('playing')
    expect(mediaSessionMock.metadata).toEqual({
      title: 'Somi — 雲海檜林',
      artist: '台灣黑熊 · Cloud Forest',
      album: 'Somi 夜間助眠陪伴',
      artwork: [
        { src: './icons/hypnos-192.png', sizes: '192x192', type: 'image/png' },
        { src: './icons/hypnos-512.png', sizes: '512x512', type: 'image/png' },
      ],
    })

    bridge.sync({ track: SLOW_TIDE, isPlaying: false })

    expect(mediaSessionMock.playbackState).toBe('paused')
    expect(mediaSessionMock.metadata?.title).toBe('Somi — 月光潮汐')
    expect(mediaSessionMock.metadata?.artist).toBe('台灣白海豚 · Moon Tide')

    bridge.sync({ track: trackFor('moon-tide', 'focus'), isPlaying: true })
    expect(mediaSessionMock.metadata?.title).toBe('Somi — 海島電台')
    expect(mediaSessionMock.metadata?.album).toBe('Somi 工作專注')

    bridge.dispose()
  })

  it('binds play, pause, previoustrack, and nexttrack handlers and clears them on dispose', () => {
    const { handlers } = installMockMediaSession()
    installKeepAliveMocks()
    const onPlay = vi.fn()
    const onPause = vi.fn()
    const onPreviousTrack = vi.fn()
    const onNextTrack = vi.fn()

    const bridge = createMediaSessionBridge({
      onPlay,
      onPause,
      onPreviousTrack,
      onNextTrack,
    })

    handlers.get('play')?.({ action: 'play' })
    handlers.get('pause')?.({ action: 'pause' })
    handlers.get('previoustrack')?.({ action: 'previoustrack' })
    handlers.get('nexttrack')?.({ action: 'nexttrack' })

    expect(onPlay).toHaveBeenCalledTimes(1)
    expect(onPause).toHaveBeenCalledTimes(1)
    expect(onPreviousTrack).toHaveBeenCalledTimes(1)
    expect(onNextTrack).toHaveBeenCalledTimes(1)

    bridge.dispose()

    expect(handlers.get('play')).toBeNull()
    expect(handlers.get('pause')).toBeNull()
    expect(handlers.get('previoustrack')).toBeNull()
    expect(handlers.get('nexttrack')).toBeNull()
  })

  it('catches TypeError from unsupported setActionHandler actions without aborting other bindings', () => {
    const { mediaSessionMock, handlers } = installMockMediaSession()
    installKeepAliveMocks()
    mediaSessionMock.setActionHandler.mockImplementation(
      (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
        if (action === 'previoustrack') {
          throw new TypeError("The provided value 'previoustrack' is not a valid enum value")
        }
        handlers.set(action, handler)
      },
    )

    const onPlay = vi.fn()
    const onPause = vi.fn()
    const onNextTrack = vi.fn()

    const bridge = createMediaSessionBridge({
      onPlay,
      onPause,
      onPreviousTrack: vi.fn(),
      onNextTrack,
    })

    handlers.get('play')?.({ action: 'play' })
    handlers.get('pause')?.({ action: 'pause' })
    handlers.get('nexttrack')?.({ action: 'nexttrack' })

    expect(onPlay).toHaveBeenCalledTimes(1)
    expect(onPause).toHaveBeenCalledTimes(1)
    expect(onNextTrack).toHaveBeenCalledTimes(1)

    expect(() => bridge.dispose()).not.toThrow()
    expect(handlers.get('play')).toBeNull()
    expect(handlers.get('pause')).toBeNull()
    expect(handlers.get('nexttrack')).toBeNull()
  })

  it('plays a 1s 8kHz mono 16-bit silent PCM WAV keep-alive loop while playing, pauses on pause, and revokes URL on dispose', async () => {
    installMockMediaSession()
    const {
      audioSessionMock,
      createdBlobs,
      audioInstances,
      createObjectURL,
      revokeObjectURL,
    } = installKeepAliveMocks()

    const bridge = createMediaSessionBridge({
      onPlay: vi.fn(),
      onPause: vi.fn(),
      onPreviousTrack: vi.fn(),
      onNextTrack: vi.fn(),
    })

    // Idle sync should not allocate or play keep-alive audio
    bridge.sync({ track: DEEP_MIST, isPlaying: false })
    expect(createObjectURL).not.toHaveBeenCalled()
    expect(audioInstances).toHaveLength(0)

    // Start playing -> configures audioSession, creates silent WAV Blob, starts unmuted looping audio
    bridge.sync({ track: DEEP_MIST, isPlaying: true })

    expect(audioSessionMock.type).toBe('playback')
    expect(createObjectURL).toHaveBeenCalledTimes(1)
    expect(createdBlobs).toHaveLength(1)
    expect(createdBlobs[0].type).toBe('audio/wav')
    expect(createdBlobs[0].size).toBe(16044)

    const wavBytes = new DataView(await createdBlobs[0].arrayBuffer())
    expect(readAscii(wavBytes, 0, 4)).toBe('RIFF')
    expect(wavBytes.getUint32(4, true)).toBe(16036)
    expect(readAscii(wavBytes, 8, 4)).toBe('WAVE')
    expect(readAscii(wavBytes, 12, 4)).toBe('fmt ')
    expect(wavBytes.getUint32(16, true)).toBe(16)
    expect(wavBytes.getUint16(20, true)).toBe(1) // PCM
    expect(wavBytes.getUint16(22, true)).toBe(1) // Mono
    expect(wavBytes.getUint32(24, true)).toBe(8000) // 8 kHz
    expect(wavBytes.getUint32(28, true)).toBe(16000) // ByteRate
    expect(wavBytes.getUint16(32, true)).toBe(2) // BlockAlign
    expect(wavBytes.getUint16(34, true)).toBe(16) // 16-bit
    expect(readAscii(wavBytes, 36, 4)).toBe('data')
    expect(wavBytes.getUint32(40, true)).toBe(16000)
    for (let offset = 44; offset < wavBytes.byteLength; offset += 2) {
      expect(wavBytes.getInt16(offset, true)).toBe(0)
    }

    expect(audioInstances).toHaveLength(1)
    const audioEl = audioInstances[0]
    expect(audioEl.src).toBe('blob:somi-keepalive-1')
    expect(audioEl.loop).toBe(true)
    expect(audioEl.playsInline).toBe(true)
    expect(audioEl.muted).toBe(false)
    expect(audioEl.play).toHaveBeenCalledTimes(1)

    // Switching track while already playing keeps keep-alive running without restarting
    bridge.sync({ track: SLOW_TIDE, isPlaying: true })
    expect(createObjectURL).toHaveBeenCalledTimes(1)
    expect(audioEl.play).toHaveBeenCalledTimes(1)

    // Pause / completion stops keep-alive and resets position
    audioEl.currentTime = 0.42
    bridge.sync({ track: SLOW_TIDE, isPlaying: false })
    expect(audioEl.pause).toHaveBeenCalledTimes(1)
    expect(audioEl.currentTime).toBe(0)

    // Resuming playback reuses the silent audio element
    bridge.sync({ track: SLOW_TIDE, isPlaying: true })
    expect(createObjectURL).toHaveBeenCalledTimes(1)
    expect(audioEl.play).toHaveBeenCalledTimes(2)

    // Dispose pauses audio and revokes blob URL
    bridge.dispose()
    expect(audioEl.pause).toHaveBeenCalledTimes(2)
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:somi-keepalive-1')
  })

  it('degrades gracefully without throwing when Media Session, Audio, or ObjectURL are unavailable or play fails', () => {
    vi.stubGlobal('Audio', undefined)
    vi.stubGlobal('MediaMetadata', undefined)
    Reflect.deleteProperty(navigator, 'mediaSession')
    Reflect.deleteProperty(navigator, 'audioSession')
    Reflect.deleteProperty(URL, 'createObjectURL')
    Reflect.deleteProperty(URL, 'revokeObjectURL')

    const bridge = createMediaSessionBridge({
      onPlay: vi.fn(),
      onPause: vi.fn(),
      onPreviousTrack: vi.fn(),
      onNextTrack: vi.fn(),
    })

    expect(() => bridge.sync({ track: DEEP_MIST, isPlaying: true })).not.toThrow()
    expect(() => bridge.sync({ track: SLOW_TIDE, isPlaying: false })).not.toThrow()
    expect(() => bridge.dispose()).not.toThrow()

    // Also test rejected play() Promise and synchronous throw / undefined return in jsdom
    installMockMediaSession()
    installKeepAliveMocks({
      playImpl: () => Promise.reject(new DOMException('Playback prevented', 'NotAllowedError')),
    })

    const bridgeWithReject = createMediaSessionBridge({
      onPlay: vi.fn(),
      onPause: vi.fn(),
      onPreviousTrack: vi.fn(),
      onNextTrack: vi.fn(),
    })

    expect(() => bridgeWithReject.sync({ track: DEEP_MIST, isPlaying: true })).not.toThrow()
    expect(() => bridgeWithReject.dispose()).not.toThrow()

    // Also test jsdom-style undefined return and synchronous throw from play()
    installKeepAliveMocks({ playImpl: () => undefined })
    const bridgeWithUndefinedPlay = createMediaSessionBridge({
      onPlay: vi.fn(),
      onPause: vi.fn(),
      onPreviousTrack: vi.fn(),
      onNextTrack: vi.fn(),
    })
    expect(() => bridgeWithUndefinedPlay.sync({ track: DEEP_MIST, isPlaying: true })).not.toThrow()
    expect(() => bridgeWithUndefinedPlay.dispose()).not.toThrow()

    installKeepAliveMocks({
      playImpl: () => {
        throw new Error('Audio play failed synchronously')
      },
    })
    const bridgeWithSyncThrow = createMediaSessionBridge({
      onPlay: vi.fn(),
      onPause: vi.fn(),
      onPreviousTrack: vi.fn(),
      onNextTrack: vi.fn(),
    })
    expect(() => bridgeWithSyncThrow.sync({ track: DEEP_MIST, isPlaying: true })).not.toThrow()
    expect(() => bridgeWithSyncThrow.dispose()).not.toThrow()
  })
})
