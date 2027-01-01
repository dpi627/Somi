import type { NoiseType, TrackId, TrackMode } from '../types/somi'
import type { SfxKind } from './paperSfx'

export type SoundEngineEvent =
  | { type: 'loading'; trackId: TrackId; progress: number }
  | { type: 'ready'; trackId: TrackId }
  | { type: 'playing'; trackId: TrackId }
  | { type: 'paused' }
  | { type: 'error'; message: string }

export interface PlayOptions {
  fadeInSec?: number
  mode?: TrackMode
}

export interface SwitchTrackOptions {
  crossfadeSec?: number
  mode?: TrackMode
}

export interface SoundEngine {
  play(trackId: TrackId, options?: PlayOptions): Promise<void>
  pause(options?: { fadeOutSec?: number }): Promise<void>
  switchTrack(trackId: TrackId, options?: SwitchTrackOptions): Promise<void>
  setMasterVolume(volume: number): void
  setMuted(muted: boolean): void
  setNoise(type: NoiseType, level: number): void
  scheduleSleepFadeOut(durationSec: number): void
  cancelSleepFadeOut(): void
  /** Re-times the sleep arc: seconds until the music should be at its deepest, or null for no timer. */
  setSleepArcLength(seconds: number | null): void
  /** One quiet paper sound for a gesture (opening the book, dropping a record...). */
  playSfx(kind: SfxKind): void
  subscribe(listener: (event: SoundEngineEvent) => void): () => void
  dispose(): void
}
