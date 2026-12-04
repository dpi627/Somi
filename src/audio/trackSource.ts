import type { TrackId } from '../types/somi'
import type { AudioContextLike, AudioNodeLike } from './audioContextFactory'

export interface TrackStartOptions {
  /** Context time the listening session began: the sleep arc's origin. Defaults to the start time. */
  sessionStartedAt?: number
  /** Sleep arc length in seconds; null (default) means no timer. */
  arcLengthSec?: number | null
}

export interface TrackSource {
  readonly id: TrackId
  prepare(ctx: AudioContextLike, onProgress?: (progress: number) => void): Promise<void>
  start(ctx: AudioContextLike, dest: AudioNodeLike, options?: TrackStartOptions): void
  stop(atTime?: number): void
  dispose(): void
  /** Re-times the sleep arc while playing (the sleep timer changed). */
  setArcLength?(seconds: number | null): void
}

export type TrackSourceFactory = () => TrackSource
