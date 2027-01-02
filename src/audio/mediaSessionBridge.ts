import { useEffect, useRef } from 'react'
import type { TrackMetadata } from '../types/somi'

export interface MediaSessionHandlers {
  onPlay: () => void
  onPause: () => void
  onPreviousTrack: () => void
  onNextTrack: () => void
}

export interface MediaSessionSyncState {
  track: TrackMetadata
  isPlaying: boolean
}

export interface MediaSessionBridge {
  sync(state: MediaSessionSyncState): void
  dispose(): void
}

interface AudioSessionLike {
  type: string
}

type NavigatorWithAudioSession = Navigator & {
  audioSession?: AudioSessionLike
}

type KeepAliveAudioElement = HTMLAudioElement & {
  playsInline?: boolean
}

type SupportedMediaAction = 'play' | 'pause' | 'previoustrack' | 'nexttrack'

const ARTWORK: MediaImage[] = [
  { src: './icons/hypnos-192.png', sizes: '192x192', type: 'image/png' },
  { src: './icons/hypnos-512.png', sizes: '512x512', type: 'image/png' },
]
const MEDIA_ACTIONS: readonly SupportedMediaAction[] = [
  'play',
  'pause',
  'previoustrack',
  'nexttrack',
]

const SILENT_WAV_SAMPLE_RATE = 8000
const SILENT_WAV_CHANNELS = 1
const SILENT_WAV_BITS_PER_SAMPLE = 16
const SILENT_WAV_DURATION_SEC = 1

function writeAscii(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < text.length; i += 1) {
    view.setUint8(offset + i, text.charCodeAt(i))
  }
}

function createSilentWavBlob(): Blob {
  const sampleCount = SILENT_WAV_SAMPLE_RATE * SILENT_WAV_DURATION_SEC
  const blockAlign = SILENT_WAV_CHANNELS * (SILENT_WAV_BITS_PER_SAMPLE / 8)
  const byteRate = SILENT_WAV_SAMPLE_RATE * blockAlign
  const dataByteLength = sampleCount * blockAlign
  const buffer = new ArrayBuffer(44 + dataByteLength)
  const view = new DataView(buffer)

  writeAscii(view, 0, 'RIFF')
  view.setUint32(4, 36 + dataByteLength, true)
  writeAscii(view, 8, 'WAVE')
  writeAscii(view, 12, 'fmt ')
  view.setUint32(16, 16, true) // PCM subchunk size
  view.setUint16(20, 1, true) // PCM format
  view.setUint16(22, SILENT_WAV_CHANNELS, true)
  view.setUint32(24, SILENT_WAV_SAMPLE_RATE, true)
  view.setUint32(28, byteRate, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, SILENT_WAV_BITS_PER_SAMPLE, true)
  writeAscii(view, 36, 'data')
  view.setUint32(40, dataByteLength, true)

  return new Blob([buffer], { type: 'audio/wav' })
}

function getMediaSession(): MediaSession | null {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
    return null
  }
  return navigator.mediaSession ?? null
}

function setActionHandlerSafely(
  mediaSession: MediaSession,
  action: MediaSessionAction,
  handler: MediaSessionActionHandler | null,
): void {
  if (typeof mediaSession.setActionHandler !== 'function') return
  try {
    mediaSession.setActionHandler(action, handler)
  } catch {
    // Some browsers throw TypeError for unsupported MediaSessionAction values
  }
}

function ensurePlaybackAudioSession(): void {
  if (typeof navigator === 'undefined' || !('audioSession' in navigator)) return
  const nav = navigator as NavigatorWithAudioSession
  if (!nav.audioSession) return
  try {
    nav.audioSession.type = 'playback'
  } catch {
    // Ignore read-only or restricted audioSession
  }
}

function createSilentKeepAliveController() {
  let audio: KeepAliveAudioElement | null = null
  let blobUrl: string | null = null
  let active = false

  const ensureAudioElement = (): KeepAliveAudioElement | null => {
    if (audio) return audio
    if (
      typeof Audio === 'undefined' ||
      typeof Blob === 'undefined' ||
      typeof URL === 'undefined' ||
      typeof URL.createObjectURL !== 'function'
    ) {
      return null
    }

    try {
      const wavBlob = createSilentWavBlob()
      const url = URL.createObjectURL(wavBlob)
      const element = new Audio(url) as KeepAliveAudioElement
      element.loop = true
      element.playsInline = true
      element.setAttribute?.('playsinline', '')
      blobUrl = url
      audio = element
      return element
    } catch {
      return null
    }
  }

  return {
    start() {
      ensurePlaybackAudioSession()
      if (active) return

      const element = ensureAudioElement()
      if (!element) return

      active = true
      try {
        const playResult = element.play()
        if (playResult && typeof playResult.catch === 'function') {
          playResult.catch(() => {
            // Ignore autoplay restriction or aborted play() rejections
          })
        }
      } catch {
        // Ignore environments where HTMLMediaElement.play is unimplemented
      }
    },
    pause() {
      if (!audio || !active) return
      active = false
      try {
        audio.pause()
        audio.currentTime = 0
      } catch {
        // Ignore environments where HTMLMediaElement.pause is unimplemented
      }
    },
    dispose() {
      active = false
      if (audio) {
        try {
          audio.pause()
          audio.removeAttribute?.('src')
        } catch {
          // Ignore cleanup errors
        }
        audio = null
      }
      if (blobUrl) {
        try {
          if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
            URL.revokeObjectURL(blobUrl)
          }
        } catch {
          // Ignore URL cleanup errors
        }
        blobUrl = null
      }
    },
  }
}

/** Creates a Media Session and silent keep-alive audio bridge for lock-screen playback. */
export function createMediaSessionBridge(handlers: MediaSessionHandlers): MediaSessionBridge {
  let disposed = false
  const keepAlive = createSilentKeepAliveController()

  const initialMediaSession = getMediaSession()
  if (initialMediaSession) {
    const actionBindings: Record<SupportedMediaAction, MediaSessionActionHandler> = {
      play: () => handlers.onPlay(),
      pause: () => handlers.onPause(),
      previoustrack: () => handlers.onPreviousTrack(),
      nexttrack: () => handlers.onNextTrack(),
    }

    for (const action of MEDIA_ACTIONS) {
      setActionHandlerSafely(initialMediaSession, action, actionBindings[action])
    }
  }

  return {
    sync({ track, isPlaying }) {
      if (disposed) return

      if (isPlaying) {
        keepAlive.start()
      } else {
        keepAlive.pause()
      }

      const mediaSession = getMediaSession()
      if (!mediaSession) return

      if (typeof MediaMetadata !== 'undefined') {
        try {
          mediaSession.metadata = new MediaMetadata({
            title: `Somi — ${track.title}`,
            artist: `${track.animal} · ${track.subtitle}`,
            album: track.mode === 'focus' ? 'Somi 工作專注' : 'Somi 夜間助眠陪伴',
            artwork: ARTWORK,
          })
        } catch {
          // Ignore unsupported MediaMetadata environments
        }
      }

      try {
        mediaSession.playbackState = isPlaying ? 'playing' : 'paused'
      } catch {
        // Ignore read-only or unsupported playbackState
      }
    },
    dispose() {
      if (disposed) return
      disposed = true

      keepAlive.dispose()

      const mediaSession = getMediaSession()
      if (mediaSession) {
        for (const action of MEDIA_ACTIONS) {
          setActionHandlerSafely(mediaSession, action, null)
        }
      }
    },
  }
}

export interface UseMediaSessionBridgeOptions extends MediaSessionHandlers {
  track: TrackMetadata
  isPlaying: boolean
}

/** Syncs Somi playback state and lock-screen action handlers with the browser Media Session. */
export function useMediaSessionBridge({
  track,
  isPlaying,
  onPlay,
  onPause,
  onPreviousTrack,
  onNextTrack,
}: UseMediaSessionBridgeOptions): void {
  const handlersRef = useRef<MediaSessionHandlers>({
    onPlay,
    onPause,
    onPreviousTrack,
    onNextTrack,
  })
  const bridgeRef = useRef<MediaSessionBridge | null>(null)

  useEffect(() => {
    handlersRef.current = { onPlay, onPause, onPreviousTrack, onNextTrack }
  }, [onPlay, onPause, onPreviousTrack, onNextTrack])

  useEffect(() => {
    const bridge = createMediaSessionBridge({
      onPlay: () => handlersRef.current.onPlay(),
      onPause: () => handlersRef.current.onPause(),
      onPreviousTrack: () => handlersRef.current.onPreviousTrack(),
      onNextTrack: () => handlersRef.current.onNextTrack(),
    })
    bridgeRef.current = bridge

    return () => {
      bridge.dispose()
      bridgeRef.current = null
    }
  }, [])

  useEffect(() => {
    bridgeRef.current?.sync({ track, isPlaying })
  }, [track, isPlaying])
}
