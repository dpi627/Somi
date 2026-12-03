import type { NoiseType, TrackId } from '../types/somi'

export type SoundEngineEvent =
  | { type: 'loading'; trackId: TrackId; progress: number }
  | { type: 'ready'; trackId: TrackId }
  | { type: 'playing'; trackId: TrackId }
  | { type: 'paused' }
  | { type: 'error'; message: string }

export interface SoundEngine {
  play(trackId: TrackId, options?: { fadeInSec?: number }): Promise<void>
  pause(options?: { fadeOutSec?: number }): Promise<void>
  switchTrack(trackId: TrackId, options?: { crossfadeSec?: number }): Promise<void>
  setMasterVolume(volume: number): void
  setMuted(muted: boolean): void
  setNoise(type: NoiseType, level: number): void
  scheduleSleepFadeOut(durationSec: number): void
  cancelSleepFadeOut(): void
  subscribe(listener: (event: SoundEngineEvent) => void): () => void
  dispose(): void
}
